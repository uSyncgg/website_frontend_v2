// jsdom has no ResizeObserver, which the drawn bracket uses to size itself. Import this in tests that draw one.
class NoResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
globalThis.ResizeObserver = NoResizeObserver;
