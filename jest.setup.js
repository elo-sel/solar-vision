import '@testing-library/jest-dom';

// O jsdom não implementa ResizeObserver, exigido pelo ResponsiveContainer do Recharts.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!global.ResizeObserver) {
  global.ResizeObserver = ResizeObserverStub;
}
