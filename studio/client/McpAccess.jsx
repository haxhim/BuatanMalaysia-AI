import React, { useCallback, useState } from "react";
import { Plug } from "lucide-react";
import { api, Modal, useStudio } from "./ui";
import { McpPanel } from "./McpPanel";

export function McpAccess({ onAttach, disabled }) {
  const { t, data } = useStudio();
  const [open, setOpen] = useState(false);
  const accountId = data.user.id;
  const request = useCallback((action, payload) =>
    api("mcp/" + action, "POST", { ...payload, accountId }), [accountId]);
  if (!data.mcp) return null;
  const label = t("Open MCP tools");
  return (
    <>
      {onAttach ? (
        <button className="tool mc-attach" type="button" title={label} aria-label={label}
          disabled={disabled} onClick={() => setOpen(true)}>
          <Plug size={16}/><span>MCP</span>
        </button>
      ) : (
        <button className="surface mc-settings" type="button" aria-label={label} onClick={() => setOpen(true)}>
          <Plug size={20} />
          <span><strong>{t("MCP servers")}</strong>
            <small>{t("Connect tools and use their results in project chat.")}</small>
          </span>
          <span className="mc-open">{t("Open MCP tools")}</span>
        </button>
      )}
      {open && <Modal title={t("MCP servers")} close={() => setOpen(false)}>
        <McpPanel key={accountId} t={t} scope={"studio." + accountId}
          request={request}
          insertLabel={t("Attach to chat")}
          onInsert={onAttach && ((name, text) => {
            onAttach({ name: "MCP-" + name.slice(0, 80) + ".txt", text });
            setOpen(false);
          })} />
      </Modal>}
    </>
  );
}
