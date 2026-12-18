
import { Router } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

import { extractPdfPages } from '../services/pdfService.js';
import { compareWithAdaption } from '../services/adaptionService.js';
import { runHeuristicComparison } from '../services/ruleEngine.js';

import requireAuth from '../middleware/requireAuth.js';
import AnalysisRecord from '../models/AnalysisRecord.js';

const router = Router();

function positiveIntegerEnv(name, fallback) {
  const value = Number(process.env[name] || fallback);

  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return value;
}

// All analysis routes require an authenticated student.
router.use(requireAuth);

// ==========================================
// GET STUDENT ANALYSIS HISTORY
// ==========================================

router.get('/history', async (req, res) => {
  try {
    const records = await AnalysisRecord.find({
      userId: req.userId
    })
      .sort({ createdAt: -1 })
      .limit(25)
      .select('scholarshipName academicYear mode createdAt');

    return res.json({ records });

  } catch (error) {
    console.error('Analysis history error:', error);

    return res.status(500).json({
      message: 'Could not load analysis history.'
    });
  }
});

// ==========================================
// PDF UPLOAD CONFIGURATION
// ==========================================

let upload;

function getUploadMiddleware() {
  if (!upload) {
    const maxPdfMb = positiveIntegerEnv('MAX_PDF_MB', 10);

    upload = multer({
      storage: multer.memoryStorage(),

      limits: {
        fileSize: maxPdfMb * 1024 * 1024,
        files: 2
      },

      fileFilter: (_req, file, callback) => {
        const accepted =
          file.mimetype === 'application/pdf' ||
          file.originalname.toLowerCase().endsWith('.pdf');

        callback(
          accepted ? null : new Error('Only PDF files are accepted.'),
          accepted
        );
      }
    });
  }

  return upload;
}

// ==========================================
// STUDENT PROFILE VALIDATION
// ==========================================

const profileSchema = z.object({
  state: z.string().trim().min(1).max(80).default('Not provided'),

  institution: z.string().trim().max(160).optional().default(''),

  course: z.string().trim().min(1).max(160).default('Not provided'),

  year: z.string().trim().min(1).max(50).default('Not provided'),

  income: z.coerce.number().min(0).max(100000000).optional(),

  marks: z.coerce.number().min(0).max(100).optional(),

  applicationType: z.enum([
    'Fresh applicant',
    'Renewal applicant'
  ]).default('Fresh applicant'),

  category: z.string().max(80).optional().default('')
});

// ==========================================
// PDF VALIDATION
// ==========================================

function ensurePdfMagic(file, label) {
  if (
    !file?.buffer ||
    file.buffer.length < 8 ||
    file.buffer.subarray(0, 4).toString('ascii') !== '%PDF'
  ) {
    throw new Error(`${label} is not a valid PDF file.`);
  }
}

// ==========================================
// NORMALIZE AI RESPONSE
// ==========================================

function normalizeAiResult(result) {
  if (!result || !Array.isArray(result.changes)) {
    throw new Error(
      'The AI response is missing the changes array. Please retry.'
    );
  }

  const allowedTypes = new Set([
    'added',
    'removed',
    'modified',
    'unchanged'
  ]);

  const allowedImpacts = new Set([
    'potentially_affected',
    'no_apparent_impact',
    'needs_verification',
    'not_applicable'
  ]);

  const allowedSeverity = new Set([
    'critical',
    'important',
    'informational'
  ]);

  const changes = result.changes.map((change, index) => {
    if (
      !change ||
      typeof change.category !== 'string' ||
      !change.category.trim()
    ) {
      throw new Error(
        `AI change ${index + 1} has no category.`
      );
    }

    const oldPage =
      Number.isInteger(change.oldPage) && change.oldPage > 0
        ? change.oldPage
        : null;

    const newPage =
      Number.isInteger(change.newPage) && change.newPage > 0
        ? change.newPage
        : null;

    const confidence = Number(change.confidence);

    return {
      category: change.category.slice(0, 160),

      changeType: allowedTypes.has(change.changeType)
        ? change.changeType
        : 'modified',

      previous: String(
        change.previous || 'Not stated in previous notification'
      ).slice(0, 1200),

      updated: String(
        change.updated || 'Not stated in updated notification'
      ).slice(0, 1200),

      severity: allowedSeverity.has(change.severity)
        ? change.severity
        : 'informational',

      impact: allowedImpacts.has(change.impact)
        ? change.impact
        : 'needs_verification',

      explanation: String(
        change.explanation || 'Manual verification is required.'
      ).slice(0, 1600),

      recommendedAction: String(
        change.recommendedAction || 'Review the official notification.'
      ).slice(0, 1000),

      oldPage,
      newPage,

      oldQuote: String(change.oldQuote || '').slice(0, 700),

      newQuote: String(change.newQuote || '').slice(0, 700),

      confidence: Number.isFinite(confidence)
        ? Math.max(0, Math.min(1, confidence))
        : 0
    };
  });

  const documents = Array.isArray(result.documents)
    ? result.documents.slice(0, 40).map((item, index) => ({
        id: `doc-${index + 1}`,

        name: String(item.name || 'Document item').slice(0, 160),

        kind: [
          'required',
          'conditional',
          'recommended'
        ].includes(item.kind)
          ? item.kind
          : 'recommended',

        reason: String(
          item.reason || 'Review the official notification.'
        ).slice(0, 800),

        page:
          Number.isInteger(item.page) && item.page > 0
            ? item.page
            : null,

        quote: String(item.quote || '').slice(0, 700),

        newlyAdded: Boolean(item.newlyAdded),

        status: 'pending'
      }))
    : [];

  return {
    summary: String(
      result.summary || `Identified ${changes.length} policy findings.`
    ).slice(0, 2000),

    changes,

    documents,

    actionPlan: Array.isArray(result.actionPlan)
      ? result.actionPlan.slice(0, 20).map(
          item => String(item).slice(0, 500)
        )
      : [],

    limitations: Array.isArray(result.limitations)
      ? result.limitations.slice(0, 20).map(
          item => String(item).slice(0, 500)
        )
      : []
  };
}

// ==========================================
// REAL SCHOLARSHIP POLICY ANALYSIS
// ==========================================

router.post('/', (req, res) => {

  getUploadMiddleware().fields([
    { name: 'previousPdf', maxCount: 1 },
    { name: 'updatedPdf', maxCount: 1 }
  ])(req, res, async (uploadError) => {

    if (uploadError) {
      return res.status(400).json({
        message: uploadError.message || 'Upload failed.'
      });
    }

    try {

      // STEP 1: Get uploaded PDFs

      const previousFile = req.files?.previousPdf?.[0];

      const updatedFile = req.files?.updatedPdf?.[0];

      if (!previousFile || !updatedFile) {
        return res.status(400).json({
          message:
            'Upload both the previous and updated scholarship notification PDFs.'
        });
      }

      ensurePdfMagic(previousFile, 'Previous notification');

      ensurePdfMagic(updatedFile, 'Updated notification');

      // STEP 2: Validate student profile

      let profileInput;

      try {
        profileInput = JSON.parse(
          req.body.studentProfile || '{}'
        );
      } catch {
        return res.status(400).json({
          message: 'Student profile must be valid JSON.'
        });
      }

      const parsedProfile = profileSchema.safeParse(profileInput);

      if (!parsedProfile.success) {
        return res.status(400).json({
          message: 'Please correct the student profile fields.',
          errors: parsedProfile.error.flatten()
        });
      }

      // STEP 3: Scholarship information

      const schemeName = String(
        req.body.scholarshipName || 'Scholarship'
      ).trim().slice(0, 160);

      const academicYear = String(
        req.body.academicYear || ''
      ).trim().slice(0, 30);

      // STEP 4: Extract PDF content

      const [previous, updated] = await Promise.all([
        extractPdfPages(previousFile.buffer),

        extractPdfPages(updatedFile.buffer)
      ]);

      const maxPdfPages = positiveIntegerEnv('MAX_PDF_PAGES', 30);

      if (
        previous.pageCount > maxPdfPages ||
        updated.pageCount > maxPdfPages
      ) {
        return res.status(413).json({
          message:
            `Each notification must contain ${maxPdfPages} pages or fewer in this prototype.`
        });
      }

      if (previous.scanned || updated.scanned) {
        return res.status(422).json({
          message:
            'One or both PDFs appear to be scanned images without selectable text. OCR is not enabled in this build; use a text-based PDF or provide an OCR-readable copy.'
        });
      }

      if (
        previous.fullText.length < 80 ||
        updated.fullText.length < 80
      ) {
        return res.status(422).json({
          message:
            'Not enough selectable text was found in one of the PDFs to perform a reliable comparison.'
        });
      }

      // STEP 5: AI analysis or local fallback

      let result;
      let mode;

      if (process.env.ADAPTION_API_KEY) {

        const aiResult = await compareWithAdaption({
          previous,
          updated,
          profile: parsedProfile.data,
          schemeName,
          academicYear
        });

        result = normalizeAiResult(aiResult);

        mode = 'adaption_ai';

      } else {

        result = normalizeAiResult(
          runHeuristicComparison({
            previous,
            updated,
            profile: parsedProfile.data
          })
        );

        mode = 'local_rule_extraction';
      }

      // STEP 6: Validate source evidence

      const normalizeText = value =>
        String(value || '')
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();

      const quoteExistsOnPage = (doc, pageNumber, quote) => {
        if (!pageNumber || !quote) {
          return false;
        }

        const page = doc.pages.find(
          item => item.page === pageNumber
        );

        return Boolean(
          page &&
          normalizeText(page.text).includes(
            normalizeText(quote)
          )
        );
      };

      // Validate policy change evidence

      result.changes = result.changes.map(change => {

        const oldEvidenceValid = quoteExistsOnPage(
          previous,
          change.oldPage,
          change.oldQuote
        );

        const newEvidenceValid = quoteExistsOnPage(
          updated,
          change.newPage,
          change.newQuote
        );

        return {
          ...change,

          oldPage: oldEvidenceValid
            ? change.oldPage
            : null,

          newPage: newEvidenceValid
            ? change.newPage
            : null,

          oldQuote: oldEvidenceValid
            ? change.oldQuote
            : '',

          newQuote: newEvidenceValid
            ? change.newQuote
            : ''
        };
      });

      // Validate document evidence

      result.documents = result.documents.map(document => {

        const evidenceValid = quoteExistsOnPage(
          updated,
          document.page,
          document.quote
        );

        return {
          ...document,

          page: evidenceValid
            ? document.page
            : null,

          quote: evidenceValid
            ? document.quote
            : '',

          kind: evidenceValid
            ? document.kind
            : 'recommended'
        };
      });

      // STEP 7: Record analysis limitations

      if (
        previous.fullText.length > 26000 ||
        updated.fullText.length > 26000
      ) {
        result.limitations = [
          ...(result.limitations || []),

          'The document text exceeded the current AI input cap; only the first 26,000 characters per version were sent for model analysis. Review later pages manually.'
        ];
      }

      // STEP 8: Construct analysis result

      const analysis = {
        id: randomUUID(),

        mode,

        verified: false,

        createdAt: new Date().toISOString(),

        scholarshipName: schemeName,

        academicYear,

        versions: {
          previous: previousFile.originalname,
          updated: updatedFile.originalname
        },

        documentMeta: {
          previous: {
            pageCount: previous.pageCount,
            fileName: previousFile.originalname,
            size: previousFile.size
          },

          updated: {
            pageCount: updated.pageCount,
            fileName: updatedFile.originalname,
            size: updatedFile.size
          }
        },

        student: parsedProfile.data,

        ...result,

        notice: mode === 'adaption_ai'
          ? 'AI-assisted policy analysis. Review all findings and original source clauses. This is not an official eligibility decision.'
          : 'Local rule-extraction mode is active because ADAPTION_API_KEY is not configured. This limited fallback may miss semantic changes, exceptions, tables and footnotes. Manually verify all findings.',

        disclaimer:
          'ScholarShift provides decision support only. It does not establish complete scholarship eligibility or guarantee approval.'
      };

      // STEP 9: SAVE ANALYSIS TO MONGODB
      // Database: scholarshift
      // Collection: analysisrecords
      // Only the analysis result and metadata are saved.
      // Raw uploaded PDF files are not saved.

      try {

        if (!req.userId) {
          throw new Error(
            'Authenticated user ID is missing.'
          );
        }

        const savedRecord = await AnalysisRecord.create({

          userId: req.userId,

          scholarshipName: schemeName,

          academicYear: academicYear,

          mode: mode,

          result: analysis

        });

        analysis.persisted = true;

        analysis.recordId = String(savedRecord._id);

        console.log(
          'Scholarship analysis saved to MongoDB:',
          savedRecord._id
        );

      } catch (databaseError) {

        console.error(
          'MongoDB analysis save failed:',
          databaseError
        );

        analysis.persisted = false;

        analysis.persistenceWarning =
          'Analysis completed, but analysis history could not be saved. Please try again.';
      }

      // STEP 10: Return analysis result to frontend

      return res.json(analysis);

    } catch (error) {

      console.error(
        'Policy analysis failed:',
        error
      );

      const status =
        error.name === 'AbortError' ? 504 : 500;

      return res.status(status).json({
        message:
          error.message ||
          'Policy analysis failed. Please retry with text-based PDFs.'
      });
    }
  });
});

// ==========================================
// FICTIONAL DEMONSTRATION ENDPOINT
// ==========================================

const demoProfileSchema = profileSchema.extend({

  income: z.coerce.number()
    .min(0)
    .max(100000000)
    .default(230000),

  marks: z.coerce.number()
    .min(0)
    .max(100)
    .default(58)

});

router.post('/demo', (req, res) => {

  const parsed = demoProfileSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Please provide a valid student profile.',
      errors: parsed.error.flatten()
    });
  }

  const student = parsed.data;

  const oldIncomeLimit = 200000;

  const newIncomeLimit = 250000;

  const oldMarksLimit = 60;

  const newMarksLimit = 55;

  const incomeOld =
    student.income <= oldIncomeLimit;

  const incomeNew =
    student.income <= newIncomeLimit;

  const marksOld =
    student.marks >= oldMarksLimit;

  const marksNew =
    student.marks >= newMarksLimit;

  const changes = [

    {
      category: 'Family income threshold',

      changeType: 'modified',

      previous: 'Maximum annual family income: ₹2,00,000',

      updated: 'Maximum annual family income: ₹2,50,000',

      impact: incomeOld === incomeNew
        ? 'no_apparent_impact'
        : 'potentially_affected',

      explanation: incomeOld === incomeNew
        ? 'Same criterion result under both fictional thresholds.'
        : 'The sample student is above the previous threshold and within the updated threshold.',

      recommendedAction:
        'Verify the current official income rule and any exceptions.',

      severity: 'important',

      oldPage: 2,

      newPage: 2,

      oldQuote: '',

      newQuote: '',

      confidence: 1
    },

    {
      category: 'Minimum academic marks',

      changeType: 'modified',

      previous: 'Minimum marks: 60%',

      updated: 'Minimum marks: 55%',

      impact: marksOld === marksNew
        ? 'no_apparent_impact'
        : 'potentially_affected',

      explanation: marksOld === marksNew
        ? 'Same criterion result under both fictional thresholds.'
        : 'The sample student is below the previous threshold and meets the updated threshold.',

      recommendedAction:
        'Verify the official academic condition.',

      severity: 'important',

      oldPage: 3,

      newPage: 3,

      oldQuote: '',

      newQuote: '',

      confidence: 1
    },

    {
      category: 'Income certificate',

      changeType: 'unchanged',

      previous: 'Income certificate required',

      updated: 'Income certificate required',

      impact: 'no_apparent_impact',

      explanation:
        'The requirement is unchanged in this fictional dataset.',

      recommendedAction:
        'Keep the required certificate ready.',

      severity: 'informational',

      oldPage: 4,

      newPage: 4,

      oldQuote: '',

      newQuote: '',

      confidence: 1
    },

    {
      category: 'Additional renewal document',

      changeType: 'added',

      previous: 'Not listed',

      updated: 'Additional renewal document required',

      impact: student.applicationType === 'Renewal applicant'
        ? 'needs_verification'
        : 'not_applicable',

      explanation: student.applicationType === 'Renewal applicant'
        ? 'This sample item is relevant to renewal applicants and needs verification.'
        : 'This sample item is marked for renewal applicants; the current profile is a fresh applicant.',

      recommendedAction:
        'Renewal applicants should verify the updated list.',

      severity: 'important',

      oldPage: null,

      newPage: 6,

      oldQuote: '',

      newQuote: '',

      confidence: 1
    }

  ];

  return res.json({

    id: randomUUID(),

    mode: 'fictional_demo',

    verified: false,

    notice:
      'All policy figures and page references are fictional demonstration data.',

    scholarshipName: 'Sample Scholarship Scheme',

    academicYear: '2026–27',

    student,

    changes,

    documents: [

      {
        id: 'demo-income',
        name: 'Income certificate',
        kind: 'required',
        reason: 'Fictional sample requirement.',
        page: 4,
        newlyAdded: false,
        status: 'pending'
      },

      {
        id: 'demo-marks',
        name: 'Previous-year marksheet',
        kind: 'required',
        reason: 'Fictional sample requirement.',
        page: 3,
        newlyAdded: false,
        status: 'pending'
      },

      ...(student.applicationType === 'Renewal applicant'
        ? [
            {
              id: 'demo-renewal',
              name: 'Additional renewal document',
              kind: 'conditional',
              reason: 'Fictional sample renewal requirement.',
              page: 6,
              newlyAdded: true,
              status: 'pending'
            }
          ]
        : [])

    ],

    actionPlan: [
      'Review all updated policy conditions.',
      'Verify applicant-category exceptions with the scholarship authority.',
      'Prepare the required documents before applying.'
    ],

    limitations: [
      'This is a fictional demonstration, not an actual scholarship policy.'
    ],

    disclaimer:
      'This analysis checks only the fictional sample conditions and is not an official eligibility decision.'

  });

});

export default router;
