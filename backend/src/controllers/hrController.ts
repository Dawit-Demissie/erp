import { Context } from 'hono';
import pool from '../config/db';

export const createJobPosting = async (c: Context) => {
  try {
    const { title, description, department } = await c.req.json();
    const query = `
      INSERT INTO job_postings (title, description, department)
      VALUES ($1, $2, $3) RETURNING *;
    `;
    const result = await pool.query(query, [title, description, department]);
    return c.json({ status: 'success', message: 'Job posting created', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getJobPostings = async (c: Context) => {
  try {
    const result = await pool.query('SELECT * FROM job_postings ORDER BY posted_at DESC');
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const submitApplication = async (c: Context) => {
  try {
    const { job_id, applicant_name, email, phone_number, resume_url } = await c.req.json();
    const query = `
      INSERT INTO job_applications (job_id, applicant_name, email, phone_number, resume_url)
      VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    const result = await pool.query(query, [job_id, applicant_name, email, phone_number, resume_url]);
    return c.json({ status: 'success', message: 'Application submitted successfully', data: result.rows[0] }, 201);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};

export const getApplications = async (c: Context) => {
  try {
    const query = `
      SELECT ja.application_id, ja.applicant_name, ja.email, ja.phone_number, ja.resume_url, ja.status, ja.applied_at,
             jp.title AS job_title
      FROM job_applications ja
      JOIN job_postings jp ON ja.job_id = jp.job_id;
    `;
    const result = await pool.query(query);
    return c.json({ status: 'success', data: result.rows }, 200);
  } catch (error: any) {
    return c.json({ status: 'error', message: error.message }, 500);
  }
};
