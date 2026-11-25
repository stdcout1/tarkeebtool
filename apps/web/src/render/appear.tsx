import {
  type ComponentPropsWithoutRef,
  createContext,
  type ElementType,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * One-shot entrance animations that skip the first paint. An element animates only if it mounts
 * after its provider has armed (so a page load shows the sentence as it is, and a layer that
 * appears later rises in). The class is fixed at mount, so a re-render never replays it.
 */
const Armed = createContext<RefObject<boolean>>({ current: true });

/** Arms once `ready` is true (e.g. once the diagram has laid out its first frame). */
export function AppearProvider({
  ready = true,
  children,
}: {
  ready?: boolean;
  children: ReactNode;
}) {
  const armed = useRef(false);
  useEffect(() => {
    if (ready) armed.current = true;
  }, [ready]);
  return <Armed.Provider value={armed}>{children}</Armed.Provider>;
}

/** `cls` if this component mounted after the provider armed, else ''. */
export function useAppear(cls: string): string {
  const armed = useContext(Armed);
  const [on] = useState(() => armed.current);
  return on ? cls : '';
}

type Tag = 'div' | 'span' | 'button' | 'path' | 'g' | 'li' | 'section' | 'tr';
type AppearProps<T extends Tag> = { as: T; cls: string } & ComponentPropsWithoutRef<T>;

export function Appear<T extends Tag>({ as, cls, className, ...rest }: AppearProps<T>) {
  const extra = useAppear(cls);
  const Component = as as ElementType;
  return (
    <Component className={[className, extra].filter(Boolean).join(' ') || undefined} {...rest} />
  );
}
