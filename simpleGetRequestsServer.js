const express = require('express');
const app = express();
const port = 3000;
const SwaggerUI = require('swagger-ui');




const mariadb = require('mariadb');
const pool = mariadb.createPool({
	host: 'localhost',
	user:'root',
	password: 'test',
	database: 'sample',
	port: 3306,
	connectionLimit: 5
});

app.get('/snacks', (req, res, next) => {
  pool
    .query(
      `SELECT
         ITEM_ID           AS itemId,
         ITEM_NAME         AS name
       FROM foods
       ORDER BY CAST(ITEM_ID AS UNSIGNED)`
    )
    .then(rows => res.json(Array.isArray(rows) ? rows : []))
    .catch(next); 
});

app.get('/restaurants', (req, res, next) => {
  pool .query( `SELECT COMPANY_ID   AS companyId, COMPANY_NAME AS name,
         TRIM(TRAILING '\r' FROM COMPANY_CITY) AS city
       FROM company
       WHERE TRIM(TRAILING '\r' FROM COMPANY_CITY) = ?`,
      ['London']
    )
    .then(rows => res.json(Array.isArray(rows) ? rows : []))
    .catch(next);
});

app.get('/drinks', (req, res, next) => {
  pool
    .query(
      `SELECT
         TRIM(ITEMCODE) AS itemCode,
         TRIM(ITEMNAME) AS name
       FROM listofitem
       ORDER BY TRIM(ITEMCODE)`
    )
    .then(rows => res.json(Array.isArray(rows) ? rows : []))
    .catch(next);
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal error' });
});

app.post('/snacks',(req,res,next) => {
	

});

app.put('/snacks',(req,res,next)=>{


});

app.delete('/snacks',(req,res,next)=>{


});


app.listen(port, () => {
  console.log("listen on prt 3000");
});
