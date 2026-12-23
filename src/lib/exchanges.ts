export const EXCHANGE_POLICY = 'For a voluntary exchange, contact us within 7 days of delivery with your order reference. We do not offer change-of-mind refunds except under the country-specific return policies or where required by law.';
export const EXCHANGE_CONDITION = 'For voluntary exchanges, items must be unused and unworn, in their original packaging with all tags intact. Custom, personalised and one-of-a-kind pieces are excluded from voluntary exchanges.';
export const INDIA_EXCHANGE = 'In India, you pay to send the item back. We pay to ship the replacement.';
export const INTERNATIONAL_EXCHANGE = 'For international exchanges, you pay shipping both ways, including delivery of the replacement.';
export const CONSUMER_RIGHTS = 'This voluntary policy does not limit statutory cancellation, return or refund rights, including remedies for damaged, faulty, incorrect or misdescribed goods.';

export const RETURN_WINDOWS = [
  {
    code: 'IT',
    country: 'Italy',
    notice: 'Notify us within 14 calendar days of delivery to return a standard item without giving a reason.',
    details: 'Mail it back within 14 days of your notice. You may open and inspect the piece. We accept new and slightly used items, but handling beyond inspection may reduce your refund to reflect lost value where lawful. A full withdrawal includes standard outbound delivery costs.',
  },
  {
    code: 'SA',
    country: 'Saudi Arabia',
    notice: 'Notify us within 7 calendar days of delivery to return a new, unused standard item for a refund.',
    details: 'The piece must not have been used or benefited from. This condition does not restrict your rights if the item is faulty or not as described.',
  },
];

const RETURN_POSTAGE = 'For change-of-mind returns, you arrange and pay for postage by mail where permitted by law. There is no restocking fee.';
export const RETURN_INSTRUCTIONS = 'For either country, email suryajewellersjaipur@gmail.com or send a clear notice identifying your order and the items you wish to return. We will provide the mailing address and instructions. Personalised and made-to-specification pieces may be exempt where lawful. ' + RETURN_POSTAGE;
export const RETURN_REFUNDS = 'We issue refunds within 14 calendar days of your notice, or sooner if required by law. Only where permitted, we may wait until we receive the goods or proof of shipment, whichever comes first.';

export function checkoutReturnNotice(code: string) {
  const policy = RETURN_WINDOWS.find(entry => entry.code === code);
  return policy ? policy.notice + ' ' + RETURN_POSTAGE : '';
}
