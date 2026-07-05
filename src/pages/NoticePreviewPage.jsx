import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PuchoCard } from '../components/PuchoCard';
import { PuchoButton } from '../components/PuchoButton';
import { ArrowLeft, FileText } from 'lucide-react';
import { triggerPreviewDraft } from '../utils/api';
import { getResponseLogs } from '../utils/supabase';
import { toast } from 'sonner';

function hasDraftText(record) {
  return typeof record?.draft_text === 'string' && record.draft_text.trim().length > 0;
}

export default function NoticePreviewPage() {
  const { noticeId } = useParams();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({});

  useEffect(() => {
    if (!noticeId) return;
    (async () => {
      setLoading(true);
      try {
        const { data: savedDrafts, error } = await getResponseLogs(noticeId);
        if (error) throw error;

        let responseBody = savedDrafts?.find(hasDraftText);
        if (!responseBody) {
          const result = await triggerPreviewDraft(noticeId);
          console.log('[Preview] Raw result:', result?.name || 'no name', result);
          responseBody = result?.data || result;
        }

        if (hasDraftText(responseBody)) {
          console.log('[Preview] Draft text:', responseBody.draft_text.slice(0, 80));
          setDraft(responseBody.draft_text);
          setMeta({
            notice_id: responseBody.notice_id || noticeId,
            response_date: responseBody.response_date || '',
            approved_by: responseBody.approved_by || '',
            dispatched_to: responseBody.dispatched_to || '',
            dispatch_method: responseBody.dispatch_method || '',
          });
        } else {
          console.error('[Preview] No draft_text in response.', { responseBody });
          toast.error('No saved draft found for this notice.');
        }
      } catch (e) {
        toast.error(e.message || 'Failed to load draft');
      } finally {
        setLoading(false);
      }
    })();
  }, [noticeId]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-200 border-t-brand-500" />
        <p className="text-sm text-text-secondary">Loading saved draft...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="flex items-center gap-4">
        <PuchoButton variant="secondary" icon={ArrowLeft} onClick={() => navigate('/notices')}>
          Back to Notices
        </PuchoButton>
        <div>
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-500" />
            Draft Preview
          </h2>
          <p className="text-sm text-text-secondary mt-0.5">
            Saved draft for Notice <span className="font-mono text-brand-600">{noticeId}</span>
          </p>
        </div>
      </div>

      {!draft ? (
        <PuchoCard>
          <div className="text-center py-16 text-text-secondary">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">No draft found</p>
            <p className="text-sm mt-1">Generate and save a draft from the Notices page first.</p>
          </div>
        </PuchoCard>
      ) : (
        <>
          {meta.response_date && (
            <div className="flex flex-wrap gap-4 text-sm text-text-secondary">
              <span>Date: <strong className="text-text-primary">{meta.response_date}</strong></span>
              {meta.approved_by && <span>Approved: <strong className="text-text-primary">{meta.approved_by}</strong></span>}
              {meta.dispatch_method && <span>Method: <strong className="text-text-primary">{meta.dispatch_method}</strong></span>}
            </div>
          )}

          <PuchoCard className="p-6">
            <div className="bg-white rounded-lg border border-surface-border p-6 font-serif text-sm leading-relaxed text-text-primary whitespace-pre-wrap">
              {draft}
            </div>
          </PuchoCard>
        </>
      )}
    </div>
  );
}
