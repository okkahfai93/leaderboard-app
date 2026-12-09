import { Copy, Mail, MessageCircle, Send, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  canUseNativeShare,
  emailShareUrl,
  shareLink,
  telegramShareUrl,
  whatsAppShareUrl,
} from "@/lib/share";
import { track, type ShareTarget } from "@/lib/analytics";

interface ShareLinkButtonProps {
  url: string;
  title: string;
  text?: string;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  analyticsTarget?: ShareTarget;
}

export function ShareLinkButton({
  url,
  title,
  text = "",
  label,
  variant = "outline",
  size,
  className,
  analyticsTarget = "other",
}: ShareLinkButtonProps) {
  const { t } = useTranslation();
  const labelText = label ?? t("common.share");

  if (canUseNativeShare()) {
    return (
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={() => {
          void track("share_started", { target: analyticsTarget, channel: "native" });
          void shareLink({ title, text, url }).then((outcome) => {
            if (outcome === "failed") toast.error(t("share.failed"));
          });
        }}
      >
        <Share2 />
        {labelText}
      </Button>
    );
  }

  async function copy() {
    void track("share_started", { target: analyticsTarget, channel: "copy" });
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("common.copied"));
    } catch {
      toast.error(t("share.copyFailed"));
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          <Share2 />
          {labelText}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <a
            href={whatsAppShareUrl(text, url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void track("share_started", { target: analyticsTarget, channel: "whatsapp" })}
          >
            <MessageCircle className="mr-2 h-4 w-4" />
            {t("share.whatsApp")}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a
            href={telegramShareUrl(text, url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void track("share_started", { target: analyticsTarget, channel: "telegram" })}
          >
            <Send className="mr-2 h-4 w-4" />
            {t("share.telegram")}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a
            href={emailShareUrl(title, text, url)}
            onClick={() => void track("share_started", { target: analyticsTarget, channel: "email" })}
          >
            <Mail className="mr-2 h-4 w-4" />
            {t("share.email")}
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void copy()}>
          <Copy className="mr-2 h-4 w-4" />
          {t("common.copyLink")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
