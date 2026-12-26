import React from "react";
import { Chatbot, Deals, Leads } from "./SuiteSalesContacts.jsx";
import { Ads, Creatives } from "./SuiteSalesContent.jsx";
import Outreach from "./SuiteSalesOutreach.jsx";
import { SalesContext } from "./SuiteSalesUI.jsx";
import "./SuiteSales.css";

const screens = {
  ads: Ads, creatives: Creatives, leads: Leads, deals: Deals, chatbot: Chatbot,
  campaigns: Outreach, automations: Outreach,
};

export default function SuiteSales(props) {
  const Screen = screens[props.tool];
  return <SalesContext.Provider value={props}>
    <section className="sx-sales">
      <Screen key={props.tool}/>
    </section>
  </SalesContext.Provider>;
}
