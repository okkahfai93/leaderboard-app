import { useCallback, useRef, useState, type RefObject } from "react";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { config } from "@/lib/config";

export interface CaptchaControls {
  required: boolean;
  token: string | null;
  reset: () => void;
}

export function useCaptcha(): {
  ref: RefObject<TurnstileInstance | null>;
  required: boolean;
  token: string | null;
  setToken: (token: string | null) => void;
  clear: () => void;
  reset: () => void;
  controls: CaptchaControls;
} {
  const [token, setToken] = useState<string | null>(null);
  const ref = useRef<TurnstileInstance>(null);
  const required = config.turnstileSiteKey.length > 0;

  const clear = useCallback(() => setToken(null), []);
  const reset = useCallback(() => {
    setToken(null);
    ref.current?.reset();
  }, []);

  return {
    ref,
    required,
    token,
    setToken,
    clear,
    reset,
    controls: { required, token, reset },
  };
}
