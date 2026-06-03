import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Dashboard } from "@/pages/Dashboard";
import { CorrelationAnalysis } from "@/pages/CorrelationAnalysis";
import { MetricDetail } from "@/pages/MetricDetail";
import { Management } from "@/pages/Management";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/correlation" element={<CorrelationAnalysis />} />
          <Route path="/metrics/:metricA/:metricB" element={<MetricDetail />} />
          <Route path="/management" element={<Management />} />
        </Route>
      </Routes>
    </Router>
  );
}
