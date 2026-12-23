import { device } from './sessions';

describe('device', () => {
  it('names the browser and system', () => {
    expect(device('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36')).toEqual({ label: 'Chrome on Linux', phone: false });
    expect(device('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0').label).toBe('Firefox on Windows');
    expect(device('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0').label).toBe('Edge on Windows');
    expect(device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15').label).toBe('Safari on macOS');
    expect(device('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toEqual({ label: 'Safari on iOS', phone: true });
    expect(device('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')).toEqual({ label: 'Chrome on Android', phone: true });
  });

  it('falls back when it can’t tell', () => {
    expect(device(null).label).toBe('Unknown browser');
    expect(device('curl/8.5.0').label).toBe('Unknown browser');
  });
});
