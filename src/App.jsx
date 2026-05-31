import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CarritoProvider } from './context/CarritoContext';
import AppRouter from './routes/AppRouter';
import './assets/styles/global.css';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CarritoProvider>
          <AppRouter />
        </CarritoProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}