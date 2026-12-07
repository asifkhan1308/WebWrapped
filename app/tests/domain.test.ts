import { siteFromUrl } from '../src/shared/domain';

describe('siteFromUrl', () => {
  it('reduces to the registrable domain', () => {
    expect(siteFromUrl('https://www.figma.com/file/abc?x=1')).toBe('figma.com');
    expect(siteFromUrl('https://docs.google.com/document/d/1')).toBe('google.com');
    expect(siteFromUrl('https://news.bbc.co.uk/sport')).toBe('bbc.co.uk');
  });
  it('rejects things that must never be stored', () => {
    expect(siteFromUrl('chrome://settings')).toBeNull();
    expect(siteFromUrl('file:///C:/secret.txt')).toBeNull();
    expect(siteFromUrl('http://localhost:3000')).toBeNull();
    expect(siteFromUrl('http://192.168.1.1/admin')).toBeNull();
    expect(siteFromUrl('http://intranet/')).toBeNull();
    expect(siteFromUrl('not a url')).toBeNull();
  });
});
