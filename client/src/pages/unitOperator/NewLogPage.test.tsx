import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { NewLogPage } from './NewLogPage';
import { Role } from '../../types/auth';

const mockUpsertUnitLog = vi.fn();
const mockShowModal = vi.fn();
let mockRouteParams: { id?: string } = {};
let mockLogsData: any[] = [];
let mockEditLog: any = null;
const mockSessionData = {
  id: 'sess-1',
  unitId: 'unit-1',
  isLocked: true,
  sessionStartDate: '2026-12-01',
  sessionStartTime: '08:00',
  dayStartTime: '00:00',
  plantName: 'Alpha Mill',
  plantCode: 'AM1',
  crushingCapacity: '5000 TCD',
  crushingSeason: '2026-2027',
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useParams: () => mockRouteParams,
  };
});

vi.mock('../../hooks/useModal', () => ({
  useModal: () => ({
    showModal: mockShowModal,
    ModalComponent: () => null,
  }),
}));

vi.mock('../../hooks/useScrollSpy', () => ({
  useScrollSpy: () => ({ activeSection: 'seasonStartAndOff', scrollTo: vi.fn() }),
}));

vi.mock('../../store/api/apiSlice', () => ({
  useGetDailyLogByIdQuery: (_id: string, opts: { skip?: boolean }) => ({
    data: opts?.skip ? undefined : mockEditLog,
    isLoading: false,
  }),
  useGetActiveSessionQuery: (unitId: string) => ({
    data: unitId ? mockSessionData : undefined,
    isLoading: false,
  }),
  useFetchUnitLogsQuery: () => ({
    data: mockLogsData,
    isLoading: false,
  }),
  useUpsertUnitLogMutation: () => [mockUpsertUnitLog, { isLoading: false }],
  useLockUnitLogMutation: () => [vi.fn(), { isLoading: false }],
  useSaveAndGenerateReportMutation: () => [vi.fn()],
}));

function renderWithAuth(user: any) {
  const store = configureStore({
    reducer: {
      auth: () => ({ user, token: 'tok', isAuthenticated: true }),
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter>
        <NewLogPage />
      </MemoryRouter>
    </Provider>,
  );
}

describe('NewLogPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRouteParams = {};
    mockLogsData = [];
    mockEditLog = null;
    mockUpsertUnitLog.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  });

  it('lets ORG_ADMIN edit a unit log payload via editLog.unitId even when user.unitId is null', async () => {
    mockRouteParams = { id: 'log-2' };
    mockEditLog = {
      id: 'log-2',
      unitId: 'unit-99',
      createdAt: '2026-12-01T00:00:00.000Z',
      status: 'UNLOCKED',
      dayType: 'NORMAL',
      payload: { caneCrushed: 1234 },
    };
    mockLogsData = [mockEditLog];

    renderWithAuth({
      id: 'admin-1',
      email: 'admin@mill.com',
      role: Role.ORG_ADMIN,
      orgId: 'org-1',
      unitId: null,
    });

    expect(screen.getByText('Back to Unit Details')).toBeInTheDocument();
    const saveButton = screen.getByRole('button', { name: /save data/i });
    expect(saveButton).not.toBeDisabled();

    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockUpsertUnitLog).toHaveBeenCalledWith(
        expect.objectContaining({
          unitId: 'unit-99',
          data: expect.objectContaining({ createdAt: '2026-12-01' }),
        }),
      );
    });
  });

  it('does not block current log entry when an older log was reopened by admin (unlockExpiresAt set)', () => {
    mockLogsData = [
      {
        id: 'log-1',
        unitId: 'unit-1',
        createdAt: '2026-12-01T00:00:00.000Z',
        status: 'UNLOCKED',
        unlockExpiresAt: '9999-12-31T23:59:59.000Z',
        dayType: 'NORMAL',
        payload: { caneCrushed: 5000 },
      },
      {
        id: 'log-2',
        unitId: 'unit-1',
        createdAt: '2026-12-02T00:00:00.000Z',
        status: 'LOCKED',
        unlockExpiresAt: null,
        dayType: 'NORMAL',
        payload: { caneCrushed: 5500 },
      },
    ];

    renderWithAuth({
      id: 'op-1',
      email: 'op@mill.com',
      role: Role.UNIT_OPERATOR,
      orgId: 'org-1',
      unitId: 'unit-1',
    });

    // Should advance to 2026-12-03 instead of getting stuck on 2026-12-01
    expect(screen.getByText(/Filling data for 2026-12-03/i)).toBeInTheDocument();
  });
});
