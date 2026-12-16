import { Router } from 'express';
import { employeeController } from '../controllers/employee.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createEmployeeSchema,
  employeeQuerySchema,
  updateEmployeeSchema,
} from '../validators/employee.validator';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: employeeQuerySchema }), employeeController.list);
router.get('/:id', employeeController.getById);
router.get('/:id/resume', employeeController.downloadResume);
router.post('/', validate({ body: createEmployeeSchema }), employeeController.create);
router.patch('/:id', validate({ body: updateEmployeeSchema }), employeeController.update);
router.delete('/:id', employeeController.remove);

export default router;
