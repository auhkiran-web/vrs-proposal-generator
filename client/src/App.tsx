import { Switch, Route, Router, Link, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { ProposalList } from "./pages/proposal-list";
import { ProposalForm } from "./pages/proposal-form";
import { ProposalView } from "./pages/proposal-view";
import NotFound from "./pages/not-found";
import { PerplexityAttribution } from "./components/PerplexityAttribution";
import { Shield, FileText, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

function ThemeToggle() {
  const [dark, setDark] = useState(
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return (
    <Button
      size="icon"
      variant="ghost"
      onClick={() => setDark(!dark)}
      data-testid="theme-toggle"
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

function AppHeader() {
  const [location] = useLocation();
  return (
    <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        <Link href="/">
          <div className="flex items-center gap-2 cursor-pointer" data-testid="logo-link">
            <Shield className="h-6 w-6 text-primary" />
            <span className="font-semibold text-base tracking-tight">
              VRS Proposal Generator
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button
              variant={location === "/" ? "secondary" : "ghost"}
              size="sm"
              data-testid="nav-proposals"
            >
              <FileText className="h-4 w-4 mr-1.5" />
              Proposals
            </Button>
          </Link>
          <Link href="/new">
            <Button size="sm" data-testid="nav-new-proposal">
              New Proposal
            </Button>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function AppContent() {
  return (
    <div className="min-h-screen flex flex-col">
      <AppHeader />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        <Switch>
          <Route path="/" component={ProposalList} />
          <Route path="/new" component={ProposalForm} />
          <Route path="/edit/:id" component={ProposalForm} />
          <Route path="/view/:id" component={ProposalView} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <footer className="border-t py-4 text-center">
        <PerplexityAttribution />
      </footer>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router hook={useHashLocation}>
        <AppContent />
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
