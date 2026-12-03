import type { TransitionPresentation, TransitionPresentationComponentProps } from "@remotion/transitions";
import { useMemo } from "react";
import { AbsoluteFill } from "remotion";

type Props = Record<string, never>;

/** Переход: новая сцена влетает из расфокуса с лёгким приближением, старая уходит вперёд. */
const ZoomFade: React.FC<TransitionPresentationComponentProps<Props>> = ({ children, presentationDirection, presentationProgress: p }) => {
  const style = useMemo(() => {
    if (presentationDirection === "entering") {
      const e = p * p * (3 - 2 * p);
      return { opacity: e, transform: `scale(${1.05 - 0.05 * e})`, filter: `blur(${(1 - e) * 5}px)` };
    }
    return { opacity: 1, transform: `scale(${1 + 0.03 * p * p})`, filter: `blur(${p * p * 3}px)` };
  }, [presentationDirection, p]);
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

export const zoomFade = (): TransitionPresentation<Props> => ({ component: ZoomFade, props: {} });
