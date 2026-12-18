import { useState } from "react";
import WorkloadForm, { type Workload } from "./components/WorkloadForm";
import ResultsDashboard from "./components/ResultsDashboard";

import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleDollarSign,
  Code2,
  Database,
  Gauge,
  Layers3,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

import "./App.css";

const features = [
  {
    icon: <CircleDollarSign />,
    title: "Smart Model Selection",
    description:
      "Find lower-cost models that match your quality requirements without unnecessary spending.",
  },
  {
    icon: <Zap />,
    title: "Intelligent Routing",
    description:
      "Send simple requests to smaller models and reserve powerful models for complex tasks.",
  },
  {
    icon: <Layers3 />,
    title: "Prompt Caching",
    description:
      "Identify repeated prompt content and estimate potential savings through caching.",
  },
  {
    icon: <Gauge />,
    title: "Batch Optimization",
    description:
      "Discover opportunities to reduce costs by processing requests that can wait.",
  },
  {
    icon: <ChartNoAxesCombined />,
    title: "Clear Cost Insights",
    description:
      "Understand your current spending, optimization opportunities and projected savings.",
  },
  {
    icon: <ShieldCheck />,
    title: "Quality First",
    description:
      "Explore cost reductions while respecting your workload quality requirements.",
  },
];

const steps = [
  {
    number: "01",
    title: "Describe your workload",
    description:
      "Tell us which models you use and how much traffic they handle.",
    icon: <Code2 />,
  },
  {
    number: "02",
    title: "Analyze your costs",
    description:
      "Our cost engine evaluates pricing and practical optimization levers.",
    icon: <BrainCircuit />,
  },
  {
    number: "03",
    title: "Discover your savings",
    description:
      "Get model alternatives and a clear breakdown of potential savings.",
    icon: <ChartNoAxesCombined />,
  },
];

function App() {
  const [showWorkloadForm, setShowWorkloadForm] = useState(false);
  const [analyzedWorkloads, setAnalyzedWorkloads] = useState<Workload[] | null>(
    null,
  );
  if (analyzedWorkloads !== null) {
    return (
      <ResultsDashboard
        workloads={analyzedWorkloads}
        onBack={() => {
          setAnalyzedWorkloads(null);
          setShowWorkloadForm(true);
        }}
      />
    );
  }
  console.log("Analyzed workloads:", analyzedWorkloads);

  // Show the workload form when a user clicks a Get Started button.
  if (showWorkloadForm) {
    return (
      <WorkloadForm
        onAnalyze={(workloads) => {
          setAnalyzedWorkloads(workloads);
          setShowWorkloadForm(false);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="navbar">
        <a className="brand" href="#" aria-label="LLM Cost Optimizer home">
          <span className="brand-icon">
            <BrainCircuit size={23} />
          </span>
          <span>
            LLM<span className="brand-accent">Cost</span>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#why-us">Why optimize?</a>
        </nav>

        <button
          type="button"
          className="nav-cta"
          onClick={() => setShowWorkloadForm(true)}
        >
          Get started <ArrowUpRight size={16} />
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <div className="announcement">
              <Sparkles size={14} />
              <span>Smarter AI spending starts here</span>
              <ChevronRight size={14} />
            </div>

            <h1>
              Make every AI token
              <span className="gradient-text"> cost less.</span>
            </h1>

            <p className="hero-description">
              Optimize your LLM API spending without compromising quality.
              Compare models, uncover hidden savings, and make smarter
              infrastructure decisions.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="button-primary"
                onClick={() => setShowWorkloadForm(true)}
              >
                Analyze your costs <ArrowRight size={18} />
              </button>

              <a className="button-secondary" href="#features">
                Explore features
              </a>
            </div>

            <div className="trust-note">
              <span className="trust-check">
                <Check size={13} />
              </span>
              Transparent pricing insights
              <span className="trust-dot">·</span>
              Quality-aware recommendations
            </div>
          </div>

          <div
            className="hero-visual"
            aria-label="Illustration of AI cost optimization"
          >
            <div className="visual-glow" />
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />

            <div className="floating-chip chip-top">
              <Zap size={15} /> Smart routing
            </div>

            <div className="visual-card">
              <div className="visual-card-top">
                <span className="visual-card-icon">
                  <BrainCircuit size={23} />
                </span>
                <span className="live-indicator">OPTIMIZATION ENGINE</span>
              </div>

              <div className="visual-heading">Your AI spending, optimized.</div>

              <div className="visual-subheading">
                Illustrative savings preview
              </div>

              <div className="visual-metric">
                <div>
                  <span className="metric-label">Potential savings</span>
                  <div className="metric-value">↓ 32%</div>
                </div>
                <span className="metric-badge">Example</span>
              </div>

              <div className="chart-bars">
                <div className="bar-group">
                  <div className="bar bar-before" />
                  <span>Current</span>
                </div>

                <div className="bar-group">
                  <div className="bar bar-after" />
                  <span>Optimized</span>
                </div>
              </div>

              <div className="visual-footer">
                <span>
                  <span className="legend-dot purple" /> Current spend
                </span>
                <span>
                  <span className="legend-dot green" /> Optimized spend
                </span>
              </div>
            </div>

            <div className="floating-chip chip-bottom">
              <ChartNoAxesCombined size={16} />
              Cost intelligence
            </div>
          </div>
        </section>

        <section className="provider-strip">
          <p>BUILT FOR THE AI MODELS YOU ALREADY USE</p>

          <div className="provider-list">
            <span>
              <BrainCircuit size={17} /> OpenAI
            </span>
            <span>
              <Sparkles size={17} /> Anthropic
            </span>
            <span>
              <Layers3 size={17} /> Gemini
            </span>
            <span>
              <Database size={17} /> Mistral
            </span>
            <span>
              <Zap size={17} /> DeepSeek
            </span>
            <span>
              <Code2 size={17} /> Llama
            </span>
          </div>
        </section>

        <section className="section features-section" id="features">
          <div className="section-heading">
            <span className="eyebrow">OPTIMIZE EVERY LAYER</span>

            <h2>
              More intelligence.{" "}
              <span className="gradient-text">Less spend.</span>
            </h2>

            <p>
              A practical toolkit to understand and optimize the costs behind
              your AI-powered products.
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <span className="feature-arrow">
                  <ArrowUpRight size={17} />
                </span>
              </article>
            ))}
          </div>
        </section>

        <section className="section workflow-section" id="how-it-works">
          <div className="section-heading">
            <span className="eyebrow">THREE SIMPLE STEPS</span>

            <h2>
              From API bills to{" "}
              <span className="gradient-text">better decisions.</span>
            </h2>

            <p>
              Get a clearer picture of your LLM costs and where you can improve.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step, index) => (
              <article className="step-card" key={step.number}>
                <div className="step-top">
                  <span className="step-number">{step.number}</span>
                  <span className="step-icon">{step.icon}</span>
                </div>

                <h3>{step.title}</h3>
                <p>{step.description}</p>

                {index !== 2 && <ArrowRight className="step-arrow" size={20} />}
              </article>
            ))}
          </div>
        </section>

        <section className="closing-section" id="why-us">
          <div className="closing-icon">
            <Sparkles size={24} />
          </div>

          <span className="eyebrow">SPEND SMARTER ON AI</span>

          <h2>
            Your AI budget deserves{" "}
            <span className="gradient-text">better answers.</span>
          </h2>

          <p>
            Understand your LLM spending, evaluate alternatives, and make
            informed optimization decisions.
          </p>

          <button
            type="button"
            className="button-primary"
            onClick={() => setShowWorkloadForm(true)}
          >
            Explore how it works <ArrowRight size={18} />
          </button>
        </section>
      </main>

      <footer className="footer">
        <a className="brand" href="#">
          <span className="brand-icon">
            <BrainCircuit size={21} />
          </span>

          <span>
            LLM<span className="brand-accent">Cost</span>
          </span>
        </a>

        <p>Understand your AI costs. Optimize with confidence.</p>

        <span className="copyright">
          © 2026 LLM Cost Optimizer. Built for smarter AI spending.
        </span>
      </footer>
    </div>
  );
}

export default App;
