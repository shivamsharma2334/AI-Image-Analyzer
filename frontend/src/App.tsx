import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router, Switch, Link, useLocation } from "wouter";
import Home from "./pages/home";
import History from "./pages/history";
import Admin from "./pages/admin";
import HistoryDetail from "./pages/history-detail";
import "./styles.css";

const qc = new QueryClient();

function Nav() {
  const [loc] = useLocation();
  return <header className="nav">
    <div className="navInner">
      <Link href="/" className="brand" aria-label="VisionLab home">Vision<span>Lab</span></Link>
      <nav aria-label="Main navigation">
        <Link className={loc === "/" ? "active" : ""} href="/">Analyze</Link>
        <Link className={loc === "/history" ? "active" : ""} href="/history">History</Link>
        <Link className={loc.startsWith("/admin") ? "active" : ""} href="/admin">Admin</Link>
      </nav>
    </div>
  </header>
}

function Footer() {
  return <footer className="footer">
    <div className="footerInner">
      <div>
        <Link href="/" className="footerBrand">Vision<span>Lab</span></Link>
        <p>Simple, focused image analysis powered by Groq, LangChain, LangGraph and MongoDB Atlas.</p>
      </div>
      <div className="footerLinks">
        <Link href="/">Analyze</Link>
        <Link href="/history">History</Link>
        <Link href="/admin">Admin</Link>
      </div>
      <div className="footerCopy">© {new Date().getFullYear()} VisionLab. Built for fast, structured visual insights.</div>
    </div>
  </footer>
}

function App() {
  return <QueryClientProvider client={qc}><Router><Nav/><main className="siteMain"><Switch>
    <Route path="/" component={Home}/>
    <Route path="/history" component={History}/>
    <Route path="/history/:id" component={HistoryDetail}/>
    <Route path="/admin" component={Admin}/>
    <Route component={() => <div className="empty page">Page not found.</div>}/>
  </Switch></main><Footer/></Router></QueryClientProvider>
}
export default App;
