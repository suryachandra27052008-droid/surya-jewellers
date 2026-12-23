import { describe, expect, it } from 'vitest';
import { countryCode } from './countries';
import { checkoutReturnNotice, RETURN_REFUNDS } from './exchanges';

describe('destination-specific returns', () => {
  it.each([['Italy', 14], ['Saudi Arabia', 7]])('uses the approved window for %s', (country, days) => {
    const notice = checkoutReturnNotice(countryCode(country));
    expect(notice).toContain(days + ' calendar days of delivery');
    expect(notice).toContain('pay for postage by mail');
    expect(notice).toContain('no restocking fee');
    expect(RETURN_REFUNDS).toContain('14 calendar days of your notice');
  });

  it('limits the unused condition to Saudi Arabia and does not extend these policies elsewhere', () => {
    expect(checkoutReturnNotice('SA')).toContain('unused');
    expect(checkoutReturnNotice('IT')).not.toContain('unused');
    for (const code of ['', 'IN', 'AE', 'US']) expect(checkoutReturnNotice(code)).toBe('');
  });
});
