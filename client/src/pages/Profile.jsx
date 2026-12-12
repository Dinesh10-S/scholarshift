import { useEffect, useState } from 'react';

import { Save, ShieldCheck } from 'lucide-react';

import AppShell from '../components/AppShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const initial = {
  state: 'Tamil Nadu',
  institution: '',
  degree: 'B.Tech',
  course: 'Artificial Intelligence & Data Science',
  year: '2nd year',
  income: 230000,
  marks: 58,
  applicationType: 'Fresh applicant',
  category: ''
};

export default function Profile() {
  const { user, updateProfile } = useAuth();

  const [profile, setProfile] = useState({
    ...initial,
    ...(user?.profile || {})
  });

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user?.profile) {
      setProfile({
        ...initial,
        ...user.profile
      });
    }
  }, [user?.id]);

  function update(key, value) {
    setProfile(current => ({
      ...current,
      [key]: value
    }));

    setSaved(false);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();

    setBusy(true);
    setError('');

    try {
      const payload = {
        ...profile,
        income: profile.income === ''
          ? undefined
          : Number(profile.income),

        marks: profile.marks === ''
          ? undefined
          : Number(profile.marks)
      };

      await updateProfile(payload);

      localStorage.setItem(
        'scholarshift-profile',
        JSON.stringify(payload)
      );

      setSaved(true);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not save your profile to MongoDB.'
      );

    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell
      eyebrow="STUDENT DETAILS"
      title="Student profile"
    >
      <div className="form-layout">

        <form
          className="panel form-panel"
          onSubmit={submit}
        >

          <div className="panel-heading">
            <div>
              <h3>Academic and application details</h3>
              <p>
                Only provide information relevant to the policy assessment.
              </p>
            </div>
          </div>

          <div className="form-grid">

            <label>
              State
              <select
                value={profile.state || 'Tamil Nadu'}
                onChange={e => update('state', e.target.value)}
              >
                <option>Tamil Nadu</option>
                <option>Kerala</option>
                <option>Karnataka</option>
                <option>Andhra Pradesh</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Institution
              <input
                value={profile.institution || ''}
                onChange={e => update('institution', e.target.value)}
                placeholder="Enter college or institution"
              />
            </label>

            <label>
              Degree
              <select
                value={profile.degree || 'B.Tech'}
                onChange={e => update('degree', e.target.value)}
              >
                <option>B.Tech</option>
                <option>B.E.</option>
                <option>B.Sc.</option>
                <option>B.Com.</option>
                <option>M.Tech</option>
                <option>M.Sc.</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Course / Department
              <input
                value={profile.course || ''}
                onChange={e => update('course', e.target.value)}
              />
            </label>

            <label>
              Current academic year
              <select
                value={profile.year || '2nd year'}
                onChange={e => update('year', e.target.value)}
              >
                <option>1st year</option>
                <option>2nd year</option>
                <option>3rd year</option>
                <option>4th year</option>
                <option>Postgraduate</option>
                <option>Research</option>
              </select>
            </label>

            <label>
              Application type
              <select
                value={profile.applicationType || 'Fresh applicant'}
                onChange={e => update('applicationType', e.target.value)}
              >
                <option>Fresh applicant</option>
                <option>Renewal applicant</option>
              </select>
            </label>

            <label>
              Annual family income (₹)
              <input
                type="number"
                min="0"
                value={profile.income ?? ''}
                onChange={e => update('income', e.target.value)}
              />
            </label>

            <label>
              Academic marks (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={profile.marks ?? ''}
                onChange={e => update('marks', e.target.value)}
              />
            </label>

          </div>

          {error && (
            <div className="inline-alert">
              {error}
            </div>
          )}

          <div className="form-actions">

            <button
              className="button"
              type="submit"
              disabled={busy}
            >
              <Save size={16}/>
              {busy ? 'Saving…' : 'Save profile'}
            </button>

            {saved && (
              <span className="save-success">
                Profile saved to MongoDB.
              </span>
            )}

          </div>

        </form>

        <aside className="panel privacy-panel">

          <div className="privacy-large">
            <ShieldCheck size={23}/>
          </div>

          <h3>Your information matters</h3>

          <p>
            Your profile is saved to your ScholarShift account.
            Avoid entering Aadhaar numbers, bank details or private
            certificate information.
          </p>

          <div className="privacy-rule">
            ScholarShift provides guidance only. It does not
            determine official scholarship approval.
          </div>

        </aside>

      </div>
    </AppShell>
  );
}