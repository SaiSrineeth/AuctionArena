import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import AuctionRoom from './components/AuctionRoom';
import Results from './components/Results';

function App() {
  return (
    <Router>
      <div className="auction-container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auction/:roomCode" element={<AuctionRoom />} />
          <Route path="/results" element={<Results />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
