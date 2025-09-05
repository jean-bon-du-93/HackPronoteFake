export default abstract class ObservableValue<T> {
    private listeners: ((newValue: T) => void)[] = [];

    public addListener(listener: (value: T) => void): void {
        this.listeners.push(listener);
    }

    public removeListener(listener: (value: T) => void): void {
        this.listeners = this.listeners.filter((l) => l !== listener);
    }

    public clearListeners(): void {
        this.listeners = [];
    }

    notify(value: T): void {
        for (const listener of this.listeners) {
            listener(value);
        }
    }
}
