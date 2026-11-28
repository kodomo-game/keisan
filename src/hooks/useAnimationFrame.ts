import { useEffect, useRef } from 'react';

/** 1フレームで進める時間の上限。アプリが裏に回って戻ったときに、魚などが一気に飛ばないようにする */
const MAX_FRAME_MS = 100;

/**
 * active の間、毎フレーム callback を呼び、前のフレームからの経過時間（ミリ秒）を渡す。
 */
export function useAnimationFrame(callback: (dtMs: number) => void, active: boolean): void {
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  });

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    let last: number | null = null;
    const loop = (time: number) => {
      if (last !== null) callbackRef.current(Math.min(MAX_FRAME_MS, Math.max(0, time - last)));
      last = time;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active]);
}
