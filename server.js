const express=require('express'); const cors=require('cors'); require('dotenv').config();
const app=express(); app.use(cors()); app.use(express.json({limit:'10mb'}));
const GEMINI_API_KEY=process.env.GEMINI_API_KEY;

app.post('/api/generer',async(req,res)=>{
  const {systemPrompt,userPrompt,image}=req.body;
  try{
    let parts=[{text: systemPrompt+"\n\n"+userPrompt}];
    if(image){
      const base64=image.split(',')[1];
      parts=[
        {text: systemPrompt+"\n\nLis cette capture de conversation et "+userPrompt},
        {inlineData:{mimeType:"image/jpeg",data:base64}}
      ];
    }
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({contents:[{parts}]})
    });
    const data=await response.json();
    const texte=data.candidates[0].content.parts[0].text;
    const reponses=texte.split('\n').filter(l=>l.trim().match(/^\d+\./)).map(l=>l.replace(/^\d+\.\s*/,'').trim()).filter(l=>l.length>0);
    res.json({reponses});
  }catch(e){console.log(e); res.status(500).json({error:'Erreur serveur'});}
});
app.listen(3000,()=>console.log("✅ Backend EasyDm lancé"));