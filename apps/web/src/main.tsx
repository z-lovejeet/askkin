import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './styles.css';
import { Landing } from './pages/Landing';
import { Privacy } from './pages/Privacy';
import { DemoIndex } from './pages/DemoIndex';
import { NotFound } from './pages/NotFound';
import { HelpChatApp } from './demo/HelpChatApp';
import { HelpPrinter } from './demo/HelpPrinter';
import { HelpEmail } from './demo/HelpEmail';
import { VirusAlert } from './demo/VirusAlert';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/demo" element={<DemoIndex />} />
        <Route path="/demo/help/chatapp" element={<HelpChatApp />} />
        <Route path="/demo/help/printer" element={<HelpPrinter />} />
        <Route path="/demo/help/email" element={<HelpEmail />} />
        <Route path="/demo/virus-alert" element={<VirusAlert />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
