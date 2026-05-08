import { Navigate, Route, Routes } from 'react-router-dom';
import Lobby from './components/Lobby';
import MeetingRoom from './components/MeetingRoom';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Lobby />} />
      <Route path="/room/:roomName" element={<MeetingRoom />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
