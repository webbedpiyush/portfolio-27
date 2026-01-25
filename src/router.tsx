import { createBrowserRouter } from "react-router-dom";
import Landing from "./pages/Landing";

const routes = [
  {
    path: "/",
    element: <Landing/>,
  },
]

export const router = createBrowserRouter(routes)

