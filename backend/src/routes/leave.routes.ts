import { Router } from 'express';
import { uploadLeaveDocument } from '../config/upload';
import { leaveController } from '../controllers/leave.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  calendarQuerySchema,
  createLeaveSchema,
  leaveQuerySchema,
  updateLeaveStatusSchema,
} from '../validators/leave.validator';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: leaveQuerySchema }), leaveController.list);
router.get(
  '/calendar',
  validate({ query: calendarQuerySchema }),
  leaveController.getApprovedCalendar
);
router.post(
  '/',
  uploadLeaveDocument.single('document'),
  validate({ body: createLeaveSchema }),
  leaveController.create
);
router.patch(
  '/:id/status',
  validate({ body: updateLeaveStatusSchema }),
  leaveController.updateStatus
);
router.get('/:id/document', leaveController.downloadDocument);
router.delete('/:id', leaveController.remove);

export default router;
