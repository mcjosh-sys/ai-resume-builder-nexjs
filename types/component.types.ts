import { Prettify } from ".";

export type BaseProps<T extends Record<string, any> = Record<never, never>> = Prettify<{
    children?: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
    disabled?: boolean;
} & T>