import { Router } from 'express';
import { uploadResume } from '../config/upload';
import { candidateController } from '../controllers/candidate.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  candidateQuerySchema,
  createCandidateSchema,
  selectCandidateSchema,
  updateCandidateSchema,
} from '../validators/candidate.validator';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: candidateQuerySchema }), candidateController.list);
router.get('/:id', candidateController.getById);
router.post(
  '/',
  uploadResume.single('resume'),
  validate({ body: createCandidateSchema }),
  candidateController.create
);
router.patch(
  '/:id',
  uploadResume.single('resume'),
  validate({ body: updateCandidateSchema }),
  candidateController.update
);
router.post(
  '/:id/select',
  validate({ body: selectCandidateSchema }),
  candidateController.selectAndMove
);
router.get('/:id/resume', candidateController.downloadResume);
router.delete('/:id', candidateController.remove);

export default router;
