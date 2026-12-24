export function getRecipients(clients: { id: string; phone: string }[], chosen: ReadonlySet<string> | null) {
  const unique = new Map<string, string>();
  let invalid = 0;
  let duplicates = 0;
  for (const client of clients) {
    if (chosen && !chosen.has(client.id)) continue;
    const url = getWhatsAppUrl(client.phone);
    if (!url) invalid++;
    else if (unique.has(url)) duplicates++;
    else unique.set(url, client.id);
  }
  return { recipients: [...unique.values()], invalid, duplicates };
}

export function getWhatsAppUrl(phone: string): string | null {
  const compact = phone.trim().replace(/[\s.\/()\-]/g, '');
  const digits = compact.replace(/^(?:\+|00)/, '');
  if (!/^\d{6,15}$/.test(digits)) return null;

  // A local Italian mobile number can itself begin with 39.
  const international = compact !== digits || /^39\d{9,}$/.test(digits);
  const whatsappPhone = international ? digits : `39${digits}`;
  if (!/^[1-9]\d{5,14}$/.test(whatsappPhone)) return null;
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
