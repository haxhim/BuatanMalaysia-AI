import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Cloud,
  Copy,
  Plug,
  Search,
  Server,
  Terminal,
  Trash2,
  Unplug,
  Wrench,
} from 'lucide-react';
import './mcp.css';

// Keep capabilities in this tab. Only explicitly saved URLs survive reload.
const sessions = new Map();
const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
function isBasic(schema) {
  const props = Object.values(schema.properties || {});
  return (
    props.length > 0 &&
    props.length <= 12 &&
    !schema.oneOf &&
    !schema.anyOf &&
    !schema.allOf &&
    props.every(
      (p) =>
        p &&
        ['string', 'integer', 'number', 'boolean'].includes(p.type) &&
        (!p.enum ||
          (Array.isArray(p.enum) &&
            p.enum.every((v) => ['string', 'number', 'boolean'].includes(typeof v)))),
    )
  );
}
function Arguments({ tool, t, review, busy }) {
  const schema = tool.schema;
  const basic = isBasic(schema);
  const pairs = Object.entries(schema.properties || {});
  const defaults = Object.fromEntries(
    pairs.filter(([, p]) => p?.default !== undefined).map(([name, p]) => [name, p.default]),
  );
  const [json, raw] = useState(!basic),
    [text, set] = useState(() => JSON.stringify(defaults, null, 2)),
    [invalid, warn] = useState(false);
  const [values, update] = useState(() => Object.entries(defaults).map(([k, v]) => [k, String(v)]));
  function read() {
    if (json) {
      const obj = JSON.parse(text);
      if (!object(obj)) throw Error();
      return obj;
    }
    const args = [];
    for (const [name, p] of pairs) {
      const v = values.find(([k]) => k === name)?.[1];
      if (v === undefined || v === '') continue;
      args.push([name, p.type === 'boolean' ? v === 'true' : p.type === 'string' ? v : Number(v)]);
    }
    return Object.fromEntries(args);
  }
  function validate() {
    try {
      const args = read();
      if (schema.required?.some((name) => !Object.hasOwn(args, name))) throw Error();
      if (new TextEncoder().encode(JSON.stringify(args)).length > 16384) throw Error();
      warn(false);
      return args;
    } catch {
      warn(true);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const obj = validate();
        if (obj) review(obj);
      }}
    >
      {json ? (
        <>
          <label>
            {t('Arguments (JSON)')}
            <textarea
              required
              spellCheck="false"
              value={text}
              rows={6}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <details>
            <summary>{t('Input schema')}</summary>
            <pre>{JSON.stringify(schema, null, 2)}</pre>
          </details>
        </>
      ) : (
        pairs.map(([name, p]) => {
          const field = {
            required: schema.required?.includes(name),
            value: values.find(([key]) => key === name)?.[1] ?? '',
            onChange: (e) =>
              update([...values.filter(([k]) => k !== name), [name, e.target.value]]),
          };
          const options = p.enum || (p.type === 'boolean' ? [true, false] : null);
          return (
            <label key={name}>
              <span>
                {typeof p.title === 'string' ? p.title : name}
                {field.required ? ' *' : ''}
              </span>
              {options ? (
                <select {...field}>
                  <option value="">—</option>
                  {options.map((v, i) => (
                    <option key={i} value={String(v)}>
                      {String(v)}
                    </option>
                  ))}
                </select>
              ) : p.type === 'string' ? (
                <textarea rows={2} maxLength={16000} {...field} />
              ) : (
                <input type="number" step={p.type === 'integer' ? 1 : 'any'} {...field} />
              )}
              {typeof p.description === 'string' && <small>{p.description.slice(0, 300)}</small>}
            </label>
          );
        })
      )}
      {invalid && <p role="alert">{t('Check the required fields and JSON format.')}</p>}
      <div className="mc-actions">
        {basic && !json && (
          <button
            type="button"
            onClick={() => {
              set(JSON.stringify(read(), null, 2));
              raw(true);
            }}
          >
            {t('Edit JSON')}
          </button>
        )}
        <button className="mc-primary" disabled={busy}>
          {t('Review inputs')}
          <ArrowRight />
        </button>
      </div>
    </form>
  );
}

export function McpPanel({ scope, t, request, onInsert, insertLabel, maxBytes = 16000 }) {
  const storage = 'buma.mcp.urls.' + scope;
  const [active, change] = useState(() => sessions.get(scope));
  const [servers, load] = useState([]),
    [urls, save] = useState(() => {
      try {
        const items = JSON.parse(localStorage.getItem(storage));
        return Array.isArray(items) ? items.filter((v) => typeof v === 'string').slice(0, 12) : [];
      } catch {
        return [];
      }
    });
  const [url, edit] = useState(''),
    [remember, keep] = useState(false),
    [token, secret] = useState('');
  const [busy, wait] = useState(false),
    [error, warn] = useState(''),
    [query, search] = useState('');
  const [tool, pick] = useState(null),
    [args, review] = useState(null),
    [result, output] = useState(null),
    [copied, copy] = useState(false);
  const errors = {
    MCP_URL: t(
      'Use a public HTTPS endpoint or a local MCP port. Omit query strings and credentials.',
    ),
    MCP_INPUT: t('Check the required fields and JSON format.'),
    MCP_AUTH: t('Check the MCP access token and server permissions.'),
    MCP_ERROR: t('No valid response. Check the server before retrying.'),
    MCP_SIZE: t('The server returned too much data.'),
    MCP_BUSY: t('There are too many active connections. Try again later.'),
    MCP_VERSION: t('This MCP version is not supported.'),
    MCP_EXPIRED: t('The session ended. Connect again to continue.'),
  };
  useEffect(() => {
    let mounted = true;
    request('servers', {})
      .then((data) => {
        if (mounted) load(data.servers);
      })
      .catch(() => {
        if (mounted) warn(errors.MCP_EXPIRED);
      });
    return () => {
      mounted = false;
    };
  }, [scope, request, errors.MCP_EXPIRED]);
  function rememberList(items) {
    save(items);
    try {
      localStorage.setItem(storage, JSON.stringify(items));
    } catch {
      warn(t('This browser could not save the address.'));
    }
  }
  function choose(item) {
    pick(item);
    review(null);
    output(null);
    warn('');
    copy(false);
  }
  function reset() {
    sessions.delete(scope);
    change(null);
    choose(null);
    search('');
    secret('');
    keep(false);
  }
  async function action(fn) {
    if (busy) return;
    wait(true);
    warn('');
    try {
      await fn();
    } catch (e) {
      if (active && !['MCP_INPUT', 'MCP_BUSY'].includes(e.message)) reset();
      warn(errors[e.message] || errors.MCP_ERROR);
    } finally {
      wait(false);
    }
  }
  async function connect(server) {
    await action(async () => {
      const data = await request(
        'connect',
        server ? { server } : { url: url.trim(), token: token.trim() },
      );
      const name = server || new URL(url.trim()).host;
      const connected = { ...data, name };
      sessions.set(scope, connected);
      change(connected);
      if (!server && remember)
        rememberList([url.trim(), ...urls.filter((x) => x !== url.trim())].slice(0, 12));
      secret('');
      edit('');
      keep(false);
    });
  }
  const list =
    active?.tools?.filter((x) =>
      (x.name + ' ' + x.description).toLowerCase().includes(query.toLowerCase()),
    ) || [];
  const size = result ? new TextEncoder().encode(result.text).length : 0;
  return (
    <div className="mcp-ui" aria-busy={busy}>
      {error && <p role="alert">{error}</p>}
      {!active ? (
        <>
          <p>
            {t(
              'Connect a trusted MCP server to use its tools. Only the inputs you approve go to the tool.',
            )}
          </p>
          <div className="mc-catalog">
            {servers.map((s) => (
              <button type="button" key={s.id} disabled={busy} onClick={() => connect(s.id)}>
                {s.type === 'http' ? <Cloud /> : <Terminal />}
                <span>
                  <strong>{s.id === 'buma-local' ? t('Buma local tools') : s.id}</strong>
                  <small>
                    {s.id === 'buma-local'
                      ? t('Try time zones and word counts offline')
                      : s.type === 'http'
                        ? 'Streamable HTTP'
                        : t('Start a local process')}
                  </small>
                </span>
                <span className="mc-mini">{t('Connect')}</span>
              </button>
            ))}
          </div>
          {urls.length > 0 && (
            <div className="mc-saved">
              {urls.map((v) => (
                <div key={v}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      edit(v);
                      secret('');
                      keep(false);
                    }}
                  >
                    <Server />
                    <span>{v}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={t('Forget address') + ' ' + v}
                    onClick={() => {
                      rememberList(urls.filter((x) => x !== v));
                      if (url === v) {
                        edit('');
                        secret('');
                      }
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              connect();
            }}
          >
            <label>
              {t('MCP server URL')}
              <input
                type="url"
                autoComplete="off"
                placeholder="https://example.com/mcp"
                value={url}
                required
                maxLength={1024}
                onChange={(e) => {
                  edit(e.target.value);
                  secret('');
                }}
              />
            </label>
            <label>
              {t('Bearer token (optional)')}
              <input
                type="password"
                placeholder={t('Used for this connection only')}
                autoComplete="off"
                value={token}
                maxLength={4096}
                onChange={(e) => secret(e.target.value)}
              />
            </label>
            <label className="mc-check">
              <input type="checkbox" checked={remember} onChange={(e) => keep(e.target.checked)} />
              {t('Remember this URL in this browser')}
            </label>
            <div className="mc-actions">
              <button className="mc-primary" disabled={busy || !url.trim()}>
                <Plug />
                {t('Connect server')}
              </button>
            </div>
          </form>
        </>
      ) : (
        <>
          <div className="mc-head">
            <span>
              <Check />
              {active.name}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await request('disconnect', { id: active.id });
                  reset();
                })
              }
            >
              <Unplug />
              {t('Disconnect')}
            </button>
          </div>
          {!tool ? (
            <>
              <label className="mc-filter">
                <Search />
                <input
                  placeholder={t('Search tools')}
                  aria-label={t('Search tools')}
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="mc-catalog">
                {!list.length && <p>{t('No matching tools.')}</p>}
                {list.map((item) => (
                  <button type="button" key={item.name} onClick={() => choose(item)}>
                    <Wrench />
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
              <small>{t('Sessions close after 10 minutes without activity.')}</small>
            </>
          ) : (
            <>
              <button
                type="button"
                className="mc-back"
                disabled={busy}
                onClick={() => choose(null)}
              >
                <ArrowLeft />
                {t('All tools')}
              </button>
              <h3>{tool.name}</h3>
              <p>{tool.description}</p>
              <div hidden={!!args}>
                <Arguments key={tool.name} {...{ tool, t, review, busy }} />
              </div>
              {args && !result && (
                <>
                  <pre>{JSON.stringify(args, null, 2)}</pre>
                  <p>
                    {t(
                      'This sends the displayed inputs to the tool. It may change data in the connected service.',
                    )}
                  </p>
                  <div className="mc-actions">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        review(null);
                        warn('');
                      }}
                    >
                      {t('Edit inputs')}
                    </button>
                    <button
                      type="button"
                      className="mc-primary"
                      disabled={busy}
                      onClick={() =>
                        action(async () =>
                          output(
                            await request('call', {
                              id: active.id,
                              tool: tool.name,
                              args,
                              confirmed: true,
                            }),
                          ),
                        )
                      }
                    >
                      {t('Run tool')}
                    </button>
                  </div>
                </>
              )}
              {result && (
                <>
                  <h4>{result.failed ? t('Tool error') : t('Tool result')}</h4>
                  <pre className="mc-result">{result.text || t('No text returned.')}</pre>
                  {result.truncated && <small>{t('Showing the first part of the result.')}</small>}
                  {onInsert && size > maxBytes && (
                    <p>{t('Too long to attach. Copy the part you need.')}</p>
                  )}
                  <div className="mc-actions">
                    <button
                      type="button"
                      onClick={() => {
                        output(null);
                        review(null);
                        copy(false);
                      }}
                    >
                      {t('Edit inputs')}
                    </button>
                    {!!size && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(result.text);
                            copy(true);
                          } catch {
                            warn(t('Select the text to copy it.'));
                          }
                        }}
                      >
                        {copied ? <Check /> : <Copy />}
                        {copied ? t('Copied') : t('Copy')}
                      </button>
                    )}
                    {onInsert && !!size && !result.failed && size <= maxBytes && (
                      <button
                        type="button"
                        className="mc-primary"
                        onClick={() => onInsert(tool.name, result.text)}
                      >
                        {insertLabel}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
      {busy && <p role="status">{t('Working…')}</p>}
    </div>
  );
}
