import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import { Onboarding } from '../sidepanel/Onboarding';

createRoot(document.getElementById('root')!).render(<StrictMode><Onboarding fullPage onDone={() => {}} /></StrictMode>);
