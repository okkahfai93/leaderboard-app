import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ImagePlus, Send, UserRound, X } from "lucide-react";
import { Turnstile } from "@marsidev/react-turnstile";
import { toast } from "sonner";
import { GoogleSignInButton } from "@/features/auth/GoogleSignInButton";
import { useAuth } from "@/features/auth/AuthProvider";
import { useCaptcha, isCaptchaError } from "@/features/auth/useCaptcha";
import { useTheme } from "@/features/theme/theme-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/States";
import { config } from "@/lib/config";
import {
  FEEDBACK_IMAGE_ACCEPT,
  FEEDBACK_IMAGE_MAX_BYTES,
  FEEDBACK_IMAGE_MAX_COUNT,
  feedbackImageExtension,
  validateFeedbackImageFiles,
  type FeedbackImageError,
} from "@/lib/feedback-images";
import { submitAppFeedback } from "@/lib/api";
import { supabase } from "@/lib/supabase";

const MAX_MESSAGE_LENGTH = 2000;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function FeedbackComposer({
  mode = "member",
  onSubmitted,
  submitLabel,
}: {
  mode?: "member" | "public";
  onSubmitted?: () => void;
  submitLabel?: string;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { session, profile } = useAuth();
  const captcha = useCaptcha();
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [name, setName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [imageError, setImageError] = useState<FeedbackImageError | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );

  useEffect(() => {
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [previews]);

  const trimmed = message.trim();
  const trimmedName = name.trim();
  const trimmedEmail = contactEmail.trim().toLowerCase();
  const overLimit = message.length > MAX_MESSAGE_LENGTH;
  const publicSignedOut = mode === "public" && !session;
  const isGuest = Boolean(session?.user?.is_anonymous);
  const showContactEmail = !session || isGuest;

  useEffect(() => {
    if (!showContactEmail) setContactEmail("");
  }, [showContactEmail]);

  const canSubmit =
    trimmed.length > 0 &&
    !overLimit &&
    !saving &&
    (!publicSignedOut || (trimmedName.length > 0 && (!captcha.required || Boolean(captcha.token))));

  function imageErrorLabel(reason: FeedbackImageError): string {
    if (reason === "too_many") return t("feedback.imageTooMany", { count: FEEDBACK_IMAGE_MAX_COUNT });
    if (reason === "too_large") return t("feedback.imageTooLarge", { size: FEEDBACK_IMAGE_MAX_BYTES / 1024 / 1024 });
    return t("feedback.imageUnsupported");
  }

  function addFiles(nextFiles: File[]) {
    if (fileInputRef.current) fileInputRef.current.value = "";
    setImageError(null);
    const combined = [...files, ...nextFiles];
    const validation = validateFeedbackImageFiles(combined);
    if (validation) {
      setImageError(validation);
      return;
    }
    setFiles(combined);
  }

  function removeFile(file: File) {
    setFiles((current) => current.filter((item) => item !== file));
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setError(null);

    if (showContactEmail && trimmedEmail && (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 254)) {
      setError(t("feedback.contactEmailInvalid"));
      return;
    }

    setSaving(true);
    let userId = session?.user.id ?? null;
    const uploadedPaths: string[] = [];
    try {

      if (mode === "public" && !userId) {
        if (!trimmedName) {
          setError(t("feedback.publicNameRequired"));
          return;
        }
        const { data, error: authError } = await supabase.auth.signInAnonymously({
          options: {
            captchaToken: captcha.token ?? undefined,
            data: { display_name: trimmedName.slice(0, 60) },
          },
        });
        if (authError) throw authError;
        userId = data.session?.user.id ?? data.user?.id ?? null;
      }

      if (!userId) {
        const { data: auth } = await supabase.auth.getUser();
        userId = auth.user?.id ?? null;
      }
      if (!userId) throw new Error(t("common.authenticationRequired"));

      if (files.length > 0) {
        setUploading(true);
        for (const file of files) {
          const objectId =
            typeof crypto.randomUUID === "function"
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
          const path = `${userId}/${objectId}.${feedbackImageExtension(file)}`;
          const { error: uploadError } = await supabase.storage
            .from("feedback-images")
            .upload(path, file, {
              contentType: file.type,
              upsert: false,
            });
          if (uploadError) throw uploadError;
          uploadedPaths.push(path);
        }
        setUploading(false);
      }

      await submitAppFeedback({
        message: trimmed,
        pagePath: window.location.pathname.slice(0, 300),
        contactEmail: showContactEmail ? trimmedEmail || null : null,
        imagePaths: uploadedPaths,
      });

      toast.success(t("feedback.sent"), {
        description: t("feedback.sentBody"),
      });
      setMessage("");
      setContactEmail("");
      setFiles([]);
      setImageError(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      captcha.reset();
      onSubmitted?.();
    } catch (cause) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("feedback-images").remove(uploadedPaths);
      }
      const messageText = cause instanceof Error ? cause.message : t("feedback.sendFailed");
      const display = isCaptchaError(messageText)
        ? t("auth.captchaFailed")
        : messageText.toLowerCase().includes("anonymous sign-ins are disabled")
          ? t("auth.guestDisabled")
          : messageText;
      setError(display);
      toast.error(t("feedback.sendFailed"), { description: display });
    } finally {
      setSaving(false);
      setUploading(false);
      captcha.reset();
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      {mode === "public" && !session && (
        <div className="space-y-2">
          <Label htmlFor="feedback-name">{t("feedback.publicNameLabel")}</Label>
          <Input
            id="feedback-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("feedback.publicNamePlaceholder")}
            maxLength={60}
            autoComplete="nickname"
            disabled={saving}
          />
          <p className="text-xs text-muted-foreground">{t("feedback.publicNameHelp")}</p>
        </div>
      )}

      {mode === "public" && session && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <UserRound className="h-3.5 w-3.5" />
          {t("feedback.signedInAs", {
            name: profile?.display_name || session.user.email || t("common.unnamedMember"),
          })}
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="feedback-message">{t("feedback.prompt")}</Label>
        <Textarea
          id="feedback-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={t("feedback.placeholder")}
          rows={6}
          disabled={saving}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{t("feedback.privacy")}</p>
          <p
            className={
              overLimit
                ? "shrink-0 font-mono text-xs text-red-700 dark:text-red-300"
                : "shrink-0 font-mono text-xs text-muted-foreground"
            }
          >
            {message.length} / {MAX_MESSAGE_LENGTH}
          </p>
        </div>
      </div>

      {showContactEmail && (
        <div className="space-y-2">
          <Label htmlFor="feedback-contact-email">{t("feedback.contactEmailLabel")}</Label>
          <Input
            id="feedback-contact-email"
            type="email"
            value={contactEmail}
            onChange={(event) => setContactEmail(event.target.value)}
            placeholder={t("feedback.contactEmailPlaceholder")}
            maxLength={254}
            autoComplete="email"
            disabled={saving}
          />
          <p className="text-xs text-muted-foreground">{t("feedback.contactEmailHelp")}</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="feedback-images">{t("feedback.imagesLabel")}</Label>
        <input
          ref={fileInputRef}
          id="feedback-images"
          type="file"
          accept={FEEDBACK_IMAGE_ACCEPT}
          multiple
          className="sr-only"
          onChange={(event) => addFiles(Array.from(event.target.files ?? []))}
          disabled={saving}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={saving || files.length >= FEEDBACK_IMAGE_MAX_COUNT}
          >
            <ImagePlus className="h-4 w-4" />
            {t("feedback.addImages")}
          </Button>
          <span className="text-xs text-muted-foreground">
            {t("feedback.imagesHelp", {
              count: FEEDBACK_IMAGE_MAX_COUNT,
              size: FEEDBACK_IMAGE_MAX_BYTES / 1024 / 1024,
            })}
          </span>
        </div>
        {imageError && (
          <p className="text-xs text-red-700 dark:text-red-300">{imageErrorLabel(imageError)}</p>
        )}
        {previews.length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {previews.map((preview) => (
              <div
                key={preview.url}
                className="group relative overflow-hidden rounded-xl border border-border bg-muted/40"
              >
                <img
                  src={preview.url}
                  alt={preview.file.name}
                  className="aspect-square w-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute right-1.5 top-1.5 h-7 w-7"
                  onClick={() => removeFile(preview.file)}
                  disabled={saving}
                  aria-label={t("feedback.removeImage")}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {mode === "public" && captcha.required && !session && (
        <div className="flex justify-center">
          <Turnstile
            ref={captcha.ref}
            siteKey={config.turnstileSiteKey}
            options={{ theme: theme === "dark" ? "dark" : "light" }}
            onSuccess={captcha.setToken}
            onExpire={captcha.clear}
            onError={captcha.clear}
          />
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t("feedback.sendFailed")}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="gold" disabled={!canSubmit}>
          {saving ? <Spinner /> : <Send className="h-4 w-4" />}
          {saving
            ? uploading
              ? t("feedback.imagesUploading")
              : t("feedback.sending")
            : (submitLabel ?? t("feedback.send"))}
        </Button>
        {mode === "public" && !session && (
          <>
            <span className="text-xs text-muted-foreground">{t("feedback.orSignIn")}</span>
            <GoogleSignInButton
              variant="outline"
              label={t("feedback.signInWithGoogle")}
              postAuthRedirect="/feedback/public"
              className="w-auto"
            />
            <Button asChild variant="link" size="sm">
              <Link to="/login" state={{ from: "/feedback/public" }}>
                {t("feedback.useEmailInstead")}
              </Link>
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
