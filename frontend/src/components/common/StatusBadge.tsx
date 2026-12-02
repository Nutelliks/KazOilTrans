import { Badge } from '@/components/ui/Badge';
import type { BadgeTone } from '@/components/ui/Badge';
import { useTranslation } from '@/i18n';
import type { InquiryStatus, InquiryType, VerificationStatus } from '@/types';

const STATUS_TONE: Record<InquiryStatus, BadgeTone> = {
  NEW: 'info',
  IN_PROGRESS: 'warning',
  COMPLETED: 'success',
  REJECTED: 'danger',
};

const VERIFICATION_TONE: Record<VerificationStatus, BadgeTone> = {
  VERIFIED: 'success',
  UNVERIFIED: 'neutral',
  PENDING: 'warning',
};

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  const { t } = useTranslation();
  return <Badge tone={STATUS_TONE[status]}>{t(`status.inquiryStatus.${status}`)}</Badge>;
}

export function InquiryTypeBadge({ type }: { type: InquiryType }) {
  const { t } = useTranslation();
  return <Badge tone="neutral">{t(`status.inquiryType.${type}`)}</Badge>;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const { t } = useTranslation();
  return <Badge tone={VERIFICATION_TONE[status]}>{t(`status.verification.${status}`)}</Badge>;
}

export function PublishedBadge({ isPublished }: { isPublished: boolean }) {
  const { t } = useTranslation();
  return (
    <Badge tone={isPublished ? 'success' : 'neutral'}>
      {isPublished ? t('common.published') : t('common.unpublished')}
    </Badge>
  );
}
