import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { I18nProvider, translate } from '../i18n';
import { AuthProvider, can } from '../AuthContext';
import { StatusBadge } from '../components/Badges';
import { parseCsv } from '../pages/MasterData';
import { validateFiles } from '../pages/AssetDetail';
import { AssetLabel } from '../pages/Labels';
import App from '../App';

describe('i18n', () => {
  it('defaults to English and falls back for missing keys', () => {
    expect(translate('en', 'nav.dashboard')).toBe('Dashboard');
    expect(translate('id', 'nav.dashboard')).toBe('Dashboard');
    expect(translate('id', 'nav.logout')).toBe('Keluar');
    expect(translate('zh', 'nav.logout')).toBe('退出登录');
    expect(translate('en', 'no.such.key')).toBe('no.such.key');
  });
  it('interpolates variables', () => {
    expect(translate('en', 'scan.closed', { n: 3 })).toContain('3');
  });
});

describe('RBAC helper', () => {
  it('hides scan/delete from the User role', () => {
    const user = { role: 'USER' };
    expect(can(user, 'scan')).toBe(false);
    expect(can(user, 'delete')).toBe(false);
    expect(can({ role: 'TECHNICIAN' }, 'scan')).toBe(true);
    expect(can({ role: 'TECHNICIAN' }, 'delete')).toBe(false);
    expect(can({ role: 'ADMIN' }, 'delete')).toBe(true);
  });
});

describe('helpers', () => {
  it('parses CSV rows', () => {
    const rows = parseCsv('asset_type,serial_number\nCPU,SN1\nMOUSE,"SN,2"\n');
    expect(rows).toEqual([
      { asset_type: 'CPU', serial_number: 'SN1' },
      { asset_type: 'MOUSE', serial_number: 'SN,2' },
    ]);
  });
  it('validates attachment type and size', () => {
    const t = (k) => k;
    expect(validateFiles([{ name: 'a.png', size: 10 }], t)).toBeNull();
    expect(validateFiles([{ name: 'a.gif', size: 10 }], t)).toBe('asset.fileType');
    expect(validateFiles([{ name: 'a.jpg', size: 11 * 1024 * 1024 }], t)).toBe('asset.fileTooBig');
  });
});

describe('components', () => {
  it('renders a translated status badge', () => {
    render(
      <I18nProvider initial="id">
        <StatusBadge status="Broken" />
      </I18nProvider>
    );
    expect(screen.getByText('Rusak')).toBeInTheDocument();
  });

  it('renders printable asset label card with code and details', () => {
    const asset = {
      asset_code: 'COM-DL-0001',
      asset_type: 'CPU',
      serial_number: 'SN-TEST-123',
      workstation_code: 'WS-01',
      location_code: 'FL-01',
    };
    render(
      <I18nProvider initial="en">
        <AssetLabel asset={asset} />
      </I18nProvider>
    );
    expect(screen.getByText('COM-DL-0001')).toBeInTheDocument();
    expect(screen.getByText(/SN-TEST-123/)).toBeInTheDocument();
  });
});

describe('routing', () => {
  beforeEach(() => localStorage.clear());

  it('redirects anonymous users to the login form', () => {
    render(
      <MemoryRouter initialEntries={['/scan']}>
        <I18nProvider initial="en">
          <AuthProvider>
            <App />
          </AuthProvider>
        </I18nProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  it('enables the sign in button once credentials are typed', async () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <I18nProvider initial="en">
          <AuthProvider>
            <App />
          </AuthProvider>
        </I18nProvider>
      </MemoryRouter>
    );
    await userEvent.type(screen.getByLabelText('Username'), 'admin');
    await userEvent.type(screen.getByLabelText('Password'), 'admin123');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });
});
