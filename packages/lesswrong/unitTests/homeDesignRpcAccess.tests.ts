import { canUseHomeDesignRpc } from '../components/common/homeDesignRpcAccess';
import { getSandboxedHomePageSrcdoc, wrapBodyInSrcdoc } from '../components/common/SandboxedHomePageSrcdoc';

describe('home design RPC access', () => {
  it('allows a design owner to use their authenticated RPC bridge', () => {
    expect(canUseHomeDesignRpc('viewer-1', 'viewer-1')).toBe(true);
  });

  it('denies authenticated RPC access to a design owned by someone else', () => {
    expect(canUseHomeDesignRpc('viewer-1', 'designer-2')).toBe(false);
  });

  it('denies authenticated RPC access when the viewer has no account identity', () => {
    expect(canUseHomeDesignRpc(null, 'designer-2')).toBe(false);
  });

  it('omits the authenticated bridge by default for an untrusted design', () => {
    const srcdoc = wrapBodyInSrcdoc('<div>public design</div>', { origin: 'https://example.com' });
    expect(srcdoc).not.toContain('window.rpc = {');
  });

  it('keeps the bridge available only when explicitly enabled for a trusted design', () => {
    const srcdoc = wrapBodyInSrcdoc('<div>private design</div>', {
      origin: 'https://example.com',
      omitRpcBridge: false,
    });
    expect(srcdoc).toContain('window.rpc = {');
  });

  it('keeps the authenticated bridge enabled for the built-in homepage', () => {
    const srcdoc = getSandboxedHomePageSrcdoc({ origin: 'https://example.com' });
    expect(srcdoc).toContain('window.rpc = {');
  });
});
