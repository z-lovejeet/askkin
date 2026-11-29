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
import { Inbox } from './demo/Inbox';
import { KycUpdate, JobFee, RemoteSupport } from './demo/ScamForms';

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
        <Route path="/demo/inbox" element={<Inbox />} />
        <Route path="/demo/kyc-update" element={<KycUpdate />} />
        <Route path="/demo/job-fee" element={<JobFee />} />
        <Route path="/demo/remote-support" element={<RemoteSupport />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js'); });
