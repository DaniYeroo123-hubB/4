import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { runResultFormatterTests } from './utils/resultFormatter.test.ts';
import { runFractionUtilsTests } from './utils/fractionUtils.test.ts';

// Run Result Formatter Test Suite
const testResults = runResultFormatterTests();
if (testResults.failed === 0) {
  console.log(`[Result Formatter Test Suite] PASS (${testResults.passed} tests passed)`);
} else {
  console.error(`[Result Formatter Test Suite] FAIL (${testResults.failed} failed)`, testResults.errors);
}

// Run Fraction Utils Test Suite
const fracTestResults = runFractionUtilsTests();
if (fracTestResults.failed === 0) {
  console.log(`[Fraction Utils Test Suite] PASS (${fracTestResults.passed} tests passed)`);
} else {
  console.error(`[Fraction Utils Test Suite] FAIL (${fracTestResults.failed} failed)`, fracTestResults.errors);
}

// Register Service Worker for 100% Offline functionality
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.log('SW registration failed: ', err);
    });
  });
} else if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.log('SW registration failed: ', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

