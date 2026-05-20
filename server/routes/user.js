const express = require('express');
const oracledb = require('oracledb');
const db = require("../db");
const bcrypt = require('bcrypt');
const router = express.Router();

const saltRounds = 10;

router.post('/login', async (req, res) => {
  const { userId, pwd } = req.body;
  let connection;
  try {
    connection = await db.getConnection(); 
    const result = await connection.execute(
      `SELECT * FROM TBL_USER WHERE USERID = :userId`,
      [userId],  // ✅ pwd 제거 (bcrypt 비교를 위해 DB에서 hash값 가져옴)
      {outFormat: oracledb.OUT_FORMAT_OBJECT}
    );
    console.log(result.rows); 
    let message = "";
    let info = {};
    
    if(result.rows.length > 0){
      // ✅ bcrypt.compare(입력한 비밀번호, DB의 해시 비밀번호)
      const isMatch = await bcrypt.compare(pwd, result.rows[0].PWD);
      if(isMatch){
        message = "success";
        info = {
          userId: result.rows[0].USERID,
          userName: result.rows[0].USERNAME,
        };
      } else {
        message = "fail"; // 비밀번호 틀림
      }
    } else {
      message = "fail"; // 아이디 없음
    }
    
    res.json({ message, info });
  } catch (error) {
    console.error('Error executing query', error);
    res.status(500).send('Error executing query');
  } finally {
    if(connection) await connection.close();
  }
});

router.post('/join', async (req, res) => {
  const { userId, pwd, userName } = req.body;
  let connection;
  try {
    const hashPwd = await bcrypt.hash(pwd, saltRounds);
    connection = await db.getConnection(); 
    const result = await connection.execute(
      `INSERT INTO TBL_USER(USERID, PWD, USERNAME) VALUES(:userId, :pwd, :userName)`, 
      { userId, pwd: hashPwd, userName },  
      { autoCommit: true }
    );
    console.log(result);
    res.json({ result: "success" });
  } catch (error) {
    console.error('Error executing query', error);
    res.status(500).send('Error executing query');
  } finally {
    if(connection) await connection.close(); 
  }
});

module.exports = router;