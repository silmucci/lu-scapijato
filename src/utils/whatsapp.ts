function normalizePhoneNumber(phone: string): string {
  return phone.replace(/[\s\-()+]/g, '');
}

function looksLikeInternationalNumber(rawPhone: string): boolean {
  return rawPhone.trim().startsWith('+') || rawPhone.trim().startsWith('00');
}

export function getWhatsAppUrl(phone: string): string | null {
  const trimmedPhone = phone.trim();
  if (!trimmedPhone) {
    return null;
  }

  const normalizedPhone = normalizePhoneNumber(trimmedPhone);
  if (!/^\d+$/.test(normalizedPhone)) {
    return null;
  }

  if (looksLikeInternationalNumber(trimmedPhone) || trimmedPhone.trim().startsWith('00')) {
    return `https://wa.me/${normalizedPhone.replace(/^00/, '')}`;
  }

  if (normalizedPhone.length < 6) {
    return null;
  }

  const whatsappPhone = normalizedPhone.startsWith('39') ? normalizedPhone : `39${normalizedPhone}`;
  return `https://wa.me/${whatsappPhone}`;
}

export function getWhatsAppMessageUrl(phone: string, message: string): string | null {
  const whatsappUrl = getWhatsAppUrl(phone);
  if (!whatsappUrl) {
    return null;
  }

  const trimmedMessage = message.trim();
  if (!trimmedMessage) {
    return whatsappUrl;
  }

  return `${whatsappUrl}?text=${encodeURIComponent(trimmedMessage)}`;
}
