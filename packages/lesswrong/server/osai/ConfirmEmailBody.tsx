import React from 'react';

const sans = "'Public Sans', -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const serif = "'Source Serif 4', Georgia, 'Times New Roman', serif";

/**
 * The email that asks someone to confirm their address, on sign-up or after
 * changing it. Laid out with tables and inline styles because many email apps
 * support little else. Reads fine with images off.
 */
export const ConfirmEmailBody = ({ confirmUrl, siteUrl }: { confirmUrl: string, siteUrl: string }) => {
  // Not in React's types, but Outlook needs it.
  const navyCell: AnyBecauseHard = { bgcolor: '#0a1730', align: 'center' };
  const buttonCell: AnyBecauseHard = { bgcolor: '#1f5fff', align: 'center' };

  return <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: 'separate', border: '1px solid #e3ddcf', borderRadius: 16, overflow: 'hidden', fontFamily: sans }}>
    <tbody>
      <tr>
        <td {...navyCell} style={{ background: '#0a1730', padding: '28px 24px', color: '#ffffff', fontFamily: serif, fontSize: 24 }}>
          <img src={`${siteUrl}osai-logo-email.png`} alt="OSAI Defense" width={210} style={{ display: 'block', margin: '0 auto', width: 210, height: 'auto', border: 0 }} />
        </td>
      </tr>
      <tr>
        <td align="center" style={{ background: '#ffffff', padding: '36px 28px 32px', color: '#1b2433', fontSize: 16, lineHeight: '25px' }}>
          <h1 style={{ margin: '0 0 12px', fontFamily: serif, fontSize: 32, lineHeight: '38px', fontWeight: 600, color: '#0a1730' }}>Confirm your email</h1>
          <p style={{ margin: '0 0 26px' }}>Thanks for joining the conversation about open models. Press the button so we know this address is yours.</p>
          <table role="presentation" cellPadding={0} cellSpacing={0} align="center">
            <tbody>
              <tr>
                <td {...buttonCell} style={{ background: '#1f5fff', borderRadius: 25 }}>
                  <a href={confirmUrl} style={{ display: 'inline-block', padding: '14px 32px', borderRadius: 25, color: '#ffffff', fontFamily: sans, fontSize: 17, fontWeight: 700, textDecoration: 'none' }}>Confirm my email</a>
                </td>
              </tr>
            </tbody>
          </table>
          <p style={{ margin: '28px 0 0', fontSize: 14, lineHeight: '21px', color: '#5b6475' }}>
            Button not working? Open this link:<br />
            <a href={confirmUrl} style={{ color: '#1749cc', wordBreak: 'break-all' }}>{confirmUrl}</a>
          </p>
          <p style={{ margin: '16px 0 0', fontSize: 14, lineHeight: '21px', color: '#5b6475' }}>Not you? You can ignore this email.</p>
        </td>
      </tr>
    </tbody>
  </table>;
};
