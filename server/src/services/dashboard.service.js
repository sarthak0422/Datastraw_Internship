
import {
  Pod,
  Employee,
  Brand,
  Process,
  Assignment,
  Holiday,
  Leave,
} from "../models/index.js";

export const getDashboardStats = async () => {
  const [
    pods,
    employees,
    brands,
    processes,
    assignments,
    holidays,
    leaves,
    activeEmployees,
  ] = await Promise.all([
    Pod.countDocuments(),
    Employee.countDocuments(),
    Brand.countDocuments(),
    Process.countDocuments(),
    Assignment.countDocuments(),
    Holiday.countDocuments(),
    Leave.countDocuments(),
    Employee.countDocuments({ active: true }),
  ]);

  return {
    pods,
    employees,
    activeEmployees,
    brands,
    processes,
    assignments,
    holidays,
    leaves,
  };
};
