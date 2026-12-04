import { useState, useEffect, useMemo } from 'react';
import { CalendarX, Clock, ArrowLeft } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { analysisSchema, type AnalysisSchema } from '../../types/analysisSchema';
import { analysisConfig, getAllSectionIds } from '../../config/analysisConfig';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { FormSidebar } from '../../components/analysis/FormSidebar';
import { FormSection } from '../../components/analysis/FormSection';
import { useFormContext } from 'react-hook-form';
import { getAllFields } from '../../config/analysisConfig';
import { useUpsertUnitLogMutation, useFetchUnitLogsQuery, useSaveAndGenerateReportMutation, useGetActiveSessionQuery, useLockUnitLogMutation, useGetDailyLogByIdQuery } from '../../store/api/apiSlice';
import { useDailyLogCalculations, CALCULATIONS_CONFIG } from '../../hooks/useDailyLogCalculations';
import { useModal } from '../../hooks/useModal';
import { PowerOff } from 'lucide-react';
import { Role } from '../../types/auth';
import { getPagePath } from '../../config/routesConfig';

const getInitialValues = () => {
  const today = new Date();
  const currentDate = today.toISOString().split('T')[0];
  const hours = String(today.getHours()).padStart(2, '0');
  const minutes = String(today.getMinutes()).padStart(2, '0');
  const currentTime = `${hours}:${minutes}`;

  return {
    plantStartDate: currentDate,
    plantStartTime: currentTime,
    plantShutdownDate: currentDate,
    plantShutdownTime: currentTime,
    todayDate: currentDate,
  };
};

const CalculationsEngine = () => {
  const { control, setValue } = useFormContext();
  useDailyLogCalculations(control, setValue);
  return null;
};

export const NewLogPage = () => {
  const methods = useForm<AnalysisSchema>({
    resolver: zodResolver(analysisSchema),
    mode: 'onBlur',
    defaultValues: getInitialValues(),
  });

  const { id: editLogId } = useParams<{ id: string }>();
  const [viewMode, setViewMode] = useState<'current' | 'past'>(editLogId ? 'past' : 'current');
  const [selectedPastDate, setSelectedPastDate] = useState<string>('');

  const { user } = useSelector((state: RootState) => state.auth);
  const isOrgAdmin = user?.role === Role.ORG_ADMIN;
  const [upsertUnitLog, { isLoading: isUpserting }] = useUpsertUnitLogMutation();
  const [lockUnitLog, { isLoading: isLocking }] = useLockUnitLogMutation();
  const [saveReport] = useSaveAndGenerateReportMutation();
  const { showModal, ModalComponent } = useModal();
  const initialValues = useMemo(() => getInitialValues(), []);

  const { data: editLog, isLoading: isEditLogLoading } = useGetDailyLogByIdQuery(editLogId as string, {
    skip: !editLogId,
  });

  const effectiveUnitId = editLog?.unitId || user?.unitId || '';
  
  const { data: session, isLoading: isSessionLoading } = useGetActiveSessionQuery(effectiveUnitId, {
    skip: !effectiveUnitId,
  });
  
  const { data: logs = [], isLoading: isLogsLoading } = useFetchUnitLogsQuery(effectiveUnitId, {
    skip: !effectiveUnitId,
  });

  const { activeDate, selectedLogStatus, selectedLogId, isFillingPastData, currentDayType, hasDayEnded, missedDates } = useMemo(() => {
    let status = 'NEW';
    let sLogId = undefined;
    let nextExpectedDate: string | null = null;
    let missingOrUnlocked = false;
    let dayType = 'NORMAL';

    if (viewMode === 'past' && selectedPastDate) {
      nextExpectedDate = selectedPastDate;
    } else if (editLogId && Array.isArray(logs)) {
      const logToEdit = logs.find(l => String(l.id) === String(editLogId));
      if (logToEdit) {
        const logDateVal = logToEdit.createdAt || (logToEdit as any).date || (logToEdit as any).logDate;
        if (logDateVal) {
          nextExpectedDate = new Date(logDateVal).toISOString().split('T')[0];
        }
      }
    } else if (session?.sessionStartDate && session?.isLocked) {
      nextExpectedDate = session.sessionStartDate;

      if (Array.isArray(logs) && logs.length > 0) {
        const sortedLogsAsc = [...logs]
          .filter(log => {
             const logDateVal = log.createdAt || (log as any).date || (log as any).logDate;
             if (!logDateVal) return false;
             return new Date(logDateVal).toISOString().split('T')[0] >= session.sessionStartDate;
          })
          .sort((a, b) => {
            const d1 = new Date(a.createdAt || (a as any).date || (a as any).logDate).getTime();
            const d2 = new Date(b.createdAt || (b as any).date || (b as any).logDate).getTime();
            return d1 - d2;
          });

        const currentDate = new Date(`${session.sessionStartDate}T00:00:00Z`);
        
        for (const log of sortedLogsAsc) {
          const logDateVal = log.createdAt || (log as any).date || (log as any).logDate;
          if (!logDateVal) continue;
          const logDateStr = new Date(logDateVal).toISOString().split('T')[0];
          const currentDateStr = currentDate.toISOString().split('T')[0];
          
          if (logDateStr > currentDateStr) {
            nextExpectedDate = currentDateStr;
            missingOrUnlocked = true;
            break;
          }
          
          if (log.status === 'UNLOCKED' && !(log as any).unlockExpiresAt) {
            nextExpectedDate = logDateStr;
            missingOrUnlocked = true;
            break;
          }
          
          currentDate.setUTCDate(currentDate.getUTCDate() + 1);
        }
        
        if (!missingOrUnlocked) {
          nextExpectedDate = currentDate.toISOString().split('T')[0];
        }
      }
    }

    const calculatedActiveDate = nextExpectedDate || initialValues.todayDate;

    if (Array.isArray(logs)) {
      for (const log of logs) {
        const logDateVal = log.createdAt || (log as any).date || (log as any).logDate;
        if (!logDateVal) continue;
        const logDateStr = new Date(logDateVal).toISOString().split('T')[0];
        
        if (logDateStr === calculatedActiveDate) {
          status = log.status;
          sLogId = log.id;
          dayType = log.dayType || 'NORMAL';
        }
      }
    }

    let hasDayEnded = true;
    if (session?.dayStartTime) {
      const [h, m] = session.dayStartTime.split(':').map(Number);
      const dayEndDate = new Date(`${calculatedActiveDate}T00:00:00Z`);
      dayEndDate.setUTCDate(dayEndDate.getUTCDate() + 1);
      dayEndDate.setUTCHours(h, m, 0, 0);
      const now = new Date();
      if (now < dayEndDate) {
        hasDayEnded = false;
      }
    }

    const isFillingPastData = calculatedActiveDate < initialValues.todayDate;

    const missedDates = Array.isArray(logs) 
      ? logs
          .filter(l => l.dayType === 'MISSED_SHUTDOWN')
          .map(l => {
             const logDateVal = l.createdAt || (l as any).date || (l as any).logDate;
             return logDateVal ? new Date(logDateVal).toISOString().split('T')[0] : '';
          })
          .filter(Boolean)
          .sort()
      : [];

    return { 
      activeDate: calculatedActiveDate, 
      selectedLogStatus: status, 
      selectedLogId: sLogId,
      isFillingPastData,
      currentDayType: dayType,
      hasDayEnded: viewMode === 'past' ? true : hasDayEnded,
      missedDates
    };
  }, [logs, initialValues.todayDate, session, editLogId, viewMode, selectedPastDate]);

  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (editLogId && Array.isArray(logs) && !selectedPastDate) {
      const logToEdit = logs.find(l => String(l.id) === String(editLogId));
      if (logToEdit) {
        const logDateVal = logToEdit.createdAt || (logToEdit as any).date || (logToEdit as any).logDate;
        if (logDateVal) {
          setSelectedPastDate(new Date(logDateVal).toISOString().split('T')[0]);
        }
      }
    }
  }, [editLogId, logs, selectedPastDate]);

  const previousDayFields = useMemo(() => 
    getAllFields(analysisConfig)
      .filter(f => typeof f.previousDayData === 'string')
      .map(f => ({
        currentFieldId: f.id,
        prevFieldId: f.previousDayData as string
      })),
  []);

  const pastDates = useMemo(() => {
    if (!Array.isArray(logs)) return [];
    return logs
      .map(l => {
        const d = l.createdAt || (l as any).date || (l as any).logDate;
        return d ? new Date(d).toISOString().split('T')[0] : null;
      })
      .filter((d): d is string => d !== null)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  }, [logs]);

  useEffect(() => {
    methods.setValue('todayDate', activeDate);

    if (Array.isArray(logs)) {
      let previousLogValues: Record<string, any> = {};
      
      if (previousDayFields.length > 0) {
        const sortedLogsDesc = [...logs].filter(l => {
          const logDateVal = l.createdAt || (l as any).date || (l as any).logDate;
          if (!logDateVal) return false;
          const logDateStr = new Date(logDateVal).toISOString().split('T')[0];
          return logDateStr < activeDate;
        }).sort((a, b) => {
          const d1 = new Date(a.createdAt || (a as any).date || (a as any).logDate).getTime();
          const d2 = new Date(b.createdAt || (b as any).date || (b as any).logDate).getTime();
          return d2 - d1;
        });

        const prevLog = sortedLogsDesc.find((l) => {
          if (l.dayType && l.dayType !== 'NORMAL') return false;
          const parsed = typeof l.payload === 'string' ? JSON.parse(l.payload) : l.payload;
          return parsed && Object.keys(parsed).length > 0;
        });
        if (prevLog) {
          const prevParsed = typeof prevLog.payload === 'string' ? JSON.parse(prevLog.payload) : prevLog.payload;
          previousDayFields.forEach(({ currentFieldId, prevFieldId }) => {
            if (prevParsed[prevFieldId] !== undefined) {
              previousLogValues[currentFieldId] = prevParsed[prevFieldId];
            }
          });
        }
      }

      const log = logs.find(l => {
        const logDateVal = l.createdAt || (l as any).date || (l as any).logDate;
        if (!logDateVal) return false;
        return new Date(logDateVal).toISOString().split('T')[0] === activeDate;
      });

      if (log) {
        const parsedMetrics = typeof log.payload === 'string' ? JSON.parse(log.payload) : log.payload;
        methods.reset({ 
          ...initialValues,
          ...previousLogValues,
          ...parsedMetrics, 
          todayDate: activeDate,
          seasonStartDate: session?.sessionStartDate || '',
          seasonStartTime: session?.sessionStartTime || '',
          seasonOffDate: session?.sessionOffDate || '',
          seasonOffTime: session?.sessionOffTime || '',
          dayStartTime: session?.dayStartTime || '',
        });
      } else {
        methods.reset({ 
          ...initialValues,
          ...previousLogValues,
          todayDate: activeDate,
          seasonStartDate: session?.sessionStartDate || '',
          seasonStartTime: session?.sessionStartTime || '',
          seasonOffDate: session?.sessionOffDate || '',
          seasonOffTime: session?.sessionOffTime || '',
          dayStartTime: session?.dayStartTime || '',
        });
      }
    }
  }, [logs, session, activeDate, methods, initialValues, previousDayFields]);

  const sectionIds = getAllSectionIds(analysisConfig);
  const defaultSection = sectionIds[0] ?? '';
  const { activeSection: expanded, scrollTo: handleScrollTo } = useScrollSpy(
    sectionIds,
    defaultSection
  );


  const handleUploadData = async () => {
    if (selectedLogStatus === 'LOCKED') return;
    const data = methods.getValues();
    const { todayDate, ...rest } = data;
    const payload = {
      createdAt: activeDate,
      payload: rest as Record<string, unknown>,
    };

    try {
      await upsertUnitLog({ unitId: effectiveUnitId, data: payload }).unwrap();
    } catch (err: any) {
      await showModal({ type: 'alert', title: 'Error', message: err?.data?.message || 'Failed to save Data' });
    }
  };

  const handleMarkShutdown = async () => {
    if (selectedLogStatus === 'LOCKED') return;
    const confirmLock = await showModal({
      type: 'confirm',
      title: 'Mark Day as Shutdown',
      message: 'Are you sure you want to mark this day as a shutdown? The log will be marked as empty.',
      confirmText: 'Confirm Shutdown'
    });
    
    if (!confirmLock) return;

    const payload = {
      createdAt: activeDate,
      payload: {},
      dayType: 'SHUTDOWN'
    };

    try {
      await upsertUnitLog({ unitId: effectiveUnitId, data: payload }).unwrap();
      await showModal({ type: 'alert', title: 'Success', message: 'Day marked as shutdown successfully.' });
    } catch (err: any) {
      await showModal({ type: 'alert', title: 'Error', message: err?.data?.message || 'Failed to mark shutdown' });
    }
  };

  const handleLockData = async () => {
    if (!selectedLogId || selectedLogStatus === 'LOCKED') return;
    
    const confirmLock = await showModal({
      type: 'confirm',
      title: 'Lock Daily Log',
      message: 'Are you sure you want to manually lock this log? Once locked, you will not be able to edit it anymore.',
      confirmText: 'Lock Data'
    });
    
    if (!confirmLock) return;

    try {
      await lockUnitLog(selectedLogId).unwrap();
      await showModal({ type: 'alert', title: 'Success', message: 'Log data has been securely locked.' });
    } catch (err: any) {
      await showModal({ type: 'alert', title: 'Error', message: err?.data?.message || 'Failed to lock data.' });
    }
  };

  const onSubmit = async (data: AnalysisSchema) => {
    const { todayDate, ...rest } = data;
    const payload = {
      createdAt: activeDate,
      payload: rest as Record<string, unknown>,
    };

    try {
      setIsGenerating(true);
      const { id, fileBlob } = await saveReport(payload).unwrap();
      
      const url = URL.createObjectURL(fileBlob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Daily_Report_${id || 'new'}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      methods.reset(methods.getValues());
    } catch (error) {
      console.error("Failed to generate report", error);
      await showModal({ type: 'alert', title: 'Error', message: "Failed to generate report" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLastLocked = () => {
    if (!Array.isArray(logs)) return;
    
    const sortedLogs = [...logs].sort((a, b) => {
      const d1 = new Date(b.createdAt || (b as any).date || (b as any).logDate).getTime();
      const d2 = new Date(a.createdAt || (a as any).date || (a as any).logDate).getTime();
      return d1 - d2;
    });
    const lastLockedLog = sortedLogs.find(
      (log) => {
        const logDateVal = log.createdAt || (log as any).date || (log as any).logDate;
        if (!logDateVal) return false;
        return new Date(logDateVal).toISOString().split('T')[0] < activeDate && log.status === 'LOCKED';
      }
    );

    if (lastLockedLog) {
      const parsedMetrics = typeof lastLockedLog.payload === 'string' 
        ? JSON.parse(lastLockedLog.payload) 
        : lastLockedLog.payload;
        
      const currentValues = methods.getValues();
      const calculatedFields = CALCULATIONS_CONFIG.map(c => c.targetField);

      const filteredMetrics = { ...parsedMetrics };
      calculatedFields.forEach((field) => {
        delete filteredMetrics[field];
      });

      methods.reset({
        ...currentValues,
        ...filteredMetrics,
        todayDate: activeDate,
      });
    } else {
      showModal({ type: 'alert', title: 'Notice', message: "No previously locked log found to copy from." });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();

      const form = e.currentTarget;
      const inputs = Array.from(
        form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled])'
        )
      );

      const index = inputs.indexOf(e.target as any);
      if (index > -1) {
        if (e.shiftKey) {
          if (index > 0) {
            inputs[index - 1].focus();
          }
        } else {
          if (index < inputs.length - 1) {
            inputs[index + 1].focus();
          }
        }
      }
    }
  };

  if (isEditLogLoading || isSessionLoading || isLogsLoading) {
    return (
      <div className="flex flex-col h-full bg-slate-50 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 shadow-md"></div>
      </div>
    );
  }

  if (!session?.isLocked || !session?.sessionStartDate) {
    return (
      <div className="flex flex-col h-full bg-slate-50 items-center justify-center p-8 relative overflow-hidden">
        {/* Subtle animated background shapes */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-100/50 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/3 left-1/3 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-100/50 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        
        <div className="relative z-10 bg-white/80 backdrop-blur-xl border border-white/50 shadow-2xl shadow-indigo-900/5 rounded-3xl p-10 max-w-lg text-center transform transition-all duration-500 hover:scale-[1.02]">
          <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-orange-500/30 transform -rotate-6 transition-transform hover:rotate-0 duration-300">
            <CalendarX size={40} className="text-white" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Season Not Started</h2>
          <p className="text-slate-600 text-lg leading-relaxed mb-8 font-medium">
            Your organization administrator has not set a start date for the current crushing season. 
          </p>
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100/50">
            <p className="text-amber-800 text-sm font-bold tracking-wide">
              Please contact your administrator to configure the season settings before uploading data.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex overflow-hidden flex-col bg-white">

      <FormProvider {...methods}>
        <CalculationsEngine />
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-slate-50">
          <form
            onSubmit={methods.handleSubmit(onSubmit)}
            onKeyDown={handleKeyDown}
            className="flex flex-1 overflow-hidden flex-col lg:flex-row"
          >
          <FormSidebar
            config={analysisConfig}
            activeSection={expanded}
            onScrollTo={handleScrollTo}
            onUploadData={handleUploadData}
            onLockData={handleLockData}
            isSubmitting={isGenerating || isUpserting || isLocking}
            hasUnsavedChanges={methods.formState.isDirty}
            hasUploadedData={!!selectedLogId}
            isLocked={selectedLogStatus === 'LOCKED' || currentDayType === 'SHUTDOWN' || !hasDayEnded}
            isSequentialBlocked={false}
            blockingDate={activeDate}
            isFillingPastData={isFillingPastData}
            hideLockDataButton={!selectedLogId || selectedLogStatus === 'LOCKED' || currentDayType === 'SHUTDOWN'}
            showExportButton={!isOrgAdmin && Boolean(user?.unitId)}
          />

          <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-slate-50 relative scroll-smooth flex flex-col items-center">
            {editLogId && (
              <div className="max-w-5xl w-full mb-4">
                <Link
                  to={isOrgAdmin && effectiveUnitId ? getPagePath.orgUnitDetails(effectiveUnitId) : getPagePath.logsList()}
                  className="inline-flex items-center text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" />
                  {isOrgAdmin ? 'Back to Unit Details' : 'Back to Logs'}
                </Link>
              </div>
            )}
            
            {/* Toggle Mode */}
            {!editLogId && (
              <div className="max-w-5xl w-full mb-6 flex flex-col sm:flex-row items-center bg-white border border-slate-200 rounded-xl p-4 shadow-sm gap-4">
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setViewMode('current')}
                    className={`px-4 py-2 text-sm font-bold rounded-md transition-all ${
                      viewMode === 'current'
                        ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/60'
                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                    }`}
                  >
                    Log Today's Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('past')}
                    className={`px-4 py-2 text-sm font-bold rounded-md transition-all ${
                      viewMode === 'past'
                        ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/60'
                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                    }`}
                  >
                    View / Edit Past Data
                  </button>
                </div>

                {viewMode === 'past' && (
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-bold text-slate-600">Select Date:</label>
                    <select
                      value={selectedPastDate}
                      onChange={(e) => setSelectedPastDate(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm cursor-pointer min-w-[150px]"
                    >
                      <option value="" disabled>-- Select a Date --</option>
                      {pastDates.map(date => (
                        <option key={date} value={date}>{date}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {session && (
              <div className="max-w-5xl w-full mb-6 p-6 bg-white border border-slate-200 rounded-xl shadow-sm">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Session Plant Details</h3>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-bold uppercase rounded-md ml-auto">Read-only</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Plant Name</label>
                    <input type="text" disabled value={session.plantName || ''} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 w-full opacity-80 cursor-not-allowed" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Plant Code</label>
                    <input type="text" disabled value={session.plantCode || ''} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 w-full opacity-80 cursor-not-allowed" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Crushing Capacity</label>
                    <input type="text" disabled value={session.crushingCapacity || ''} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 w-full opacity-80 cursor-not-allowed" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Season</label>
                    <input type="text" disabled value={session.crushingSeason || ''} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 w-full opacity-80 cursor-not-allowed" />
                  </div>
                </div>
              </div>
            )}

            {missedDates.length > 0 && (
              <div className="max-w-5xl w-full mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-center shadow-sm">
                <p className="text-amber-800 font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-2">
                  <CalendarX size={18} />
                  You did not log data for {missedDates.length === 1 ? 'yesterday' : 'some days'}!
                </p>
                <p className="text-amber-700 text-xs mt-1 font-semibold">
                  Missed dates: {missedDates.join(', ')}. These days have been marked as missed shutdowns.
                </p>
              </div>
            )}

            {!hasDayEnded && selectedLogStatus !== 'LOCKED' && currentDayType !== 'SHUTDOWN' && (
              <div className="max-w-5xl w-full mb-6 p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-center shadow-sm">
                <p className="text-indigo-800 font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-2">
                  <Clock size={18} />
                  Day has not ended yet
                </p>
                <p className="text-indigo-700 text-xs mt-1 font-semibold">
                  You can only upload data for {activeDate} after {session?.dayStartTime} on the next day.
                </p>
              </div>
            )}

            {hasDayEnded && selectedLogStatus !== 'LOCKED' && currentDayType !== 'SHUTDOWN' && (
              <div className="max-w-5xl w-full flex justify-between mb-4">
                <button
                  type="button"
                  onClick={handleMarkShutdown}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg border border-rose-200 transition-all shadow-sm active:scale-[0.98] uppercase tracking-wider flex items-center gap-1.5"
                >
                  <PowerOff size={14} />
                  Mark Day as Shutdown
                </button>
                <button
                  type="button"
                  onClick={handleCopyLastLocked}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200 transition-all shadow-sm active:scale-[0.98] uppercase tracking-wider"
                >
                  Copy Yesterday's Data
                </button>
              </div>
            )}

            {currentDayType === 'SHUTDOWN' && (
              <div className="max-w-5xl w-full mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-center">
                <p className="text-rose-700 font-bold uppercase tracking-widest text-sm flex items-center justify-center gap-2">
                  <PowerOff size={18} />
                  This day is marked as a Shutdown
                </p>
              </div>
            )}

            <fieldset 
              disabled={selectedLogStatus === 'LOCKED' || currentDayType === 'SHUTDOWN' || !hasDayEnded} 
              className="max-w-5xl w-full pb-24 border-none p-0 m-0 disabled:opacity-60"
            >
              {analysisConfig.map((group) => (
                <FormSection key={group.groupId} group={group} />
              ))}
            </fieldset>
          </div>
        </form>
        </div>
      </FormProvider>
      <ModalComponent />
    </div>
  );
};
