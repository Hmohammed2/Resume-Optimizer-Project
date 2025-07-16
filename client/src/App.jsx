// App.jsx
import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Optimizer from "./pages/Optimizer";
import Pricing from "./pages/Pricing";

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Optimizer />} />
        <Route path="/pricing" element={<Pricing />} />
      </Routes>
    </>
  )
}


