import React from "react";
import { SpeedInsights } from "@vercel/speed-insights/react";

export default function Providers({children}:{children : React.ReactNode}) {
return (
  <React.StrictMode>
    <SpeedInsights/>
    {children}
  </React.StrictMode>
)
}