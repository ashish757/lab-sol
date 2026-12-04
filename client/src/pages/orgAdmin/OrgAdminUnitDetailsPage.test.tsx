import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OrgAdminUnitDetailsPage } from './OrgAdminUnitDetailsPage';

const mockNavigate = vi.fn();
const mockShowModal = vi.fn();
const mockUnlockUnitLog = vi.fn();
const mockLockUnitLog = vi.fn();

vi.mock('react-router-dom', () => ({
  useParams: () => ({ id: 'unit-1' }),
  useNavigate: () => mockNavigate,
}));

vi.mock('../../hooks/useModal', () => ({
  useModal: () => ({
    showModal: mockShowModal,
    ModalComponent: () => null,
  }),
}));

vi.mock('../../store/api/apiSlice', () => ({
  useGetUnitByIdQuery: () => ({
    isLoading: false,
    error: null,
    data: {
      id: 'unit-1',
      name: 'Alpha Sugar Mill',
      seasonStartDate: '2026-11-01',
      seasonEndDate: null,
      users: [],
    },
  }),
  useFetchUnitLogsQuery: () => ({
    isLoading: false,
    data: [
      {
        id: 'log-locked',
        createdAt: '2026-12-01T00:00:00.000Z',
        status: 'LOCKED',
        dayType: 'NORMAL',
        updatedByEmail: 'op@mill.com',
      },
      {
        id: 'log-draft',
        createdAt: '2026-12-02T00:00:00.000Z',
        status: 'UNLOCKED',
        dayType: 'NORMAL',
        updatedByEmail: 'op@mill.com',
      },
      {
        id: 'log-shutdown',
        createdAt: '2026-12-03T00:00:00.000Z',
        status: 'UNLOCKED',
        dayType: 'SHUTDOWN',
        updatedByEmail: 'op@mill.com',
      },
    ],
  }),
  useUpdateUnitMutation: () => [vi.fn()],
  useDeleteUnitMutation: () => [vi.fn()],
  useUnlockUnitLogMutation: () => [mockUnlockUnitLog],
  useLockUnitLogMutation: () => [mockLockUnitLog],
}));

describe('OrgAdminUnitDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUnlockUnitLog.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    mockLockUnitLog.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  });

  it('renders View, Edit, Lock, Unlock, and Unlock & Reset actions appropriately for admin', async () => {
    render(<OrgAdminUnitDetailsPage />);

    expect(screen.getAllByText('View')).toHaveLength(3);
    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Lock')).toBeInTheDocument();
    expect(screen.getByText('Unlock')).toBeInTheDocument();
    expect(screen.getByText('Unlock & Reset')).toBeInTheDocument();

    // Admin clicks Edit on unlocked NORMAL log
    fireEvent.click(screen.getByText('Edit'));
    expect(mockNavigate).toHaveBeenCalledWith('/unit/log-data/log-draft/edit');

    // Admin clicks Lock on unlocked NORMAL log
    mockShowModal.mockResolvedValueOnce(true);
    fireEvent.click(screen.getByText('Lock'));
    await waitFor(() => {
      expect(mockLockUnitLog).toHaveBeenCalledWith('log-draft');
    });

    // Admin clicks Unlock & Reset on SHUTDOWN log and picks Indefinitely ('0')
    mockShowModal.mockResolvedValueOnce('0');
    fireEvent.click(screen.getByText('Unlock & Reset'));
    await waitFor(() => {
      expect(mockUnlockUnitLog).toHaveBeenCalledWith({
        logId: 'log-shutdown',
        hours: 0,
        resetToNormal: true,
      });
    });
  });
});
