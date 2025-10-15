const express = require('express');
const app = express();
const port = 3000;

const fs = require('fs');
const yaml = require('js-yaml');
const swaggerUi = require('swagger-ui-express');

const dotenv = require('dotenv');
dotenv.config();
const LAMBDA_URL = process.env.LAMBDA_URL;


const mariadb = require('mariadb');
const pool = mariadb.createPool({
  host: 'localhost',
  user: 'root',
  password: 'test',
  database: 'sample',
  port: 3306,
  connectionLimit: 5
});

app.use(express.json());

const openapiSpec = yaml.load(fs.readFileSync('./openapi.yaml', 'utf8'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));

app.get('/snacks', (req, res, next) => {
  pool.query(
    `SELECT
       ITEM_ID   AS itemId,
       ITEM_NAME AS name
     FROM foods
     ORDER BY CAST(ITEM_ID AS UNSIGNED)`
  )
  .then(rows => 
	  res.json(Array.isArray(rows) ? rows : [])
  )
  .catch(next);
});

app.get('/restaurants', (req, res, next) => {
  pool.query(
    `SELECT COMPANY_ID AS companyId,
            COMPANY_NAME AS name,
            TRIM(TRAILING '\r' FROM COMPANY_CITY) AS city
     FROM company
     WHERE TRIM(TRAILING '\r' FROM COMPANY_CITY) = ?`,
    ['London']
  )
  .then(rows => 
	  res.json(Array.isArray(rows) ? rows : [])
  )
  .catch(next);
});

app.get('/drinks', (req, res,next) => {
  pool.query(
    `SELECT
       TRIM(ITEMCODE) AS itemCode,
       TRIM(ITEMNAME) AS name
     FROM listofitem
     ORDER BY TRIM(ITEMCODE)`
  )
  .then(rows => 
	  res.json(Array.isArray(rows) ? rows : [])
  )
  .catch(next);
});

app.get('/say', async (req, res) => {
  try {
    const name = req.query.keyword || 'defaukt Name';

    const response = await fetch(`${LAMBDA_URL}?name=${encodeURIComponent(name)}`);
    const result = await response.json();

    res.send(result); 
  } catch (error) {
    console.error(error);
    res.status(500).send('Error calling Lambda');
  }
});

app.post('/snacks', async (req, res, next) => {
  try {
    const { itemId, name } = req.body || {};
    if (!itemId || !name) {
      return res.status(400).json({ error: 'itemId and name are required' });
    }

    const result = await pool.query(
      'INSERT INTO foods (ITEM_ID, ITEM_NAME) VALUES (?, ?)',
      [String(itemId), String(name)]
    );

    return res.status(201).json({ itemId: String(itemId), name: String(name) });
  } catch (err) {
    next(err);
  }
});

app.put('/snacks/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const { name } = req.body || {};
    if (!name) return res.status(400).json({ error: 'name is required' });

    const result = await pool.query(
      'UPDATE foods SET ITEM_NAME = ? WHERE ITEM_ID = ?',
      [String(name), String(id)]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Snack not found' });
    }
    return res.json({ itemId: String(id), name: String(name) });
  } catch (err) {
    next(err);
  }
});

app.delete('/snacks/:id', async (req, res, next) => {
  try {
    const id = req.params.id;

    const result = await pool.query(
      'DELETE FROM foods WHERE ITEM_ID = ?',
      [String(id)]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Snack not found' });
    }
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});




app.patch('/snacks/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const { name, itemId } = req.body || {};

    const sets = [];
    const params = [];

    if (name !== undefined) { sets.push('ITEM_NAME = ?'); params.push(String(name)); }
    if (itemId !== undefined) { sets.push('ITEM_ID = ?'); params.push(String(itemId)); }

    if (sets.length === 0) {
      return res.status(400).json({ error: 'No updatable fields (provide name and/or itemId)' });
    }

    params.push(id);

    const result = await pool.query(
      `UPDATE foods SET ${sets.join(', ')} WHERE ITEM_ID = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Snack not found' });
    }

    const newId = itemId !== undefined ? String(itemId) : id;
    const rows = await pool.query(
      `SELECT ITEM_ID AS itemId, ITEM_NAME AS name FROM foods WHERE ITEM_ID = ?`,
      [newId]
    );
    return res.json(rows[0] || { itemId: newId, name });
  } catch (err) {
    next(err);
  }
});


app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal error' });
});

app.listen(port, () => {
  console.log('listen on prt 3000');
  console.log('Swagger UI: http://localhost:3000/api-docs');
});

