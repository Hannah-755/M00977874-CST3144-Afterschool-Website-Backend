let express=require("express");
let DataBase=require("../database.js");
let {MongoClient, ObjectId}=require('mongodb');
let api=express.Router();

let db=new DataBase();

api.get('/collection/:collectionName',async(request,response,next)=>
{
    let toFind={};
    let teacherSearch={};
    let results;

    const search=request.query.search;
    const teacher=request.query.teacher;

    if (!(search===undefined&&search!=="") || !(teacher===undefined&&teacher===""))
    {   
        if ((search!==undefined) && (search!==""))
        {
            toFind={$or:
                [
                    {subject:{$regex:search,$options:"i"}},
                    {location:{$regex:search,$options:"i"}},
                    {$expr:{$regexMatch:
                        {input: {$toString: "$space"},
                        regex:search,options:"i"}}
                    },
                    {$expr:{$regexMatch:
                        {input: {$toString: "$price"},
                        regex:search,options:"i"}}
                    }
                ]
            }
        }
        
        if ((teacher!==undefined)&&(teacher!==""))
        {
            toFind={$and:
                [
                    toFind,
                    {teacherid:teacher}
                ]
            }
        }

        if ((search!==undefined)&&(search!==""))
        {
            teacherSearch={$or:
                [
                    {honorific:{$regex:search,$options:"i"}},
                    {first:{$regex:search,$options:"i"}},
                    {last:{$regex:search,$options:"i"}}
                ]
            }

            if (teacher!==undefined && teacher!=="")
            {
                if (ObjectId.isValid(teacher))
                {
                    teacherSearch={$and:
                        [
                            teacherSearch,
                            {_id:new ObjectId(teacher)}
                        ]
                    }
                }
                else
                {
                    results={status:400,result:"Invalid Object ID"};
                    next(results);
                }
            }
        }
    }

    results=await db.find(request.params.collectionName,toFind,teacherSearch);
    next(results);
})

api.get("/collection/:collectionName/:id",async(request,response,next)=>
{
    let results=await db.find(request.params.collectionName, request.params.id,{},true);
    next(results);
})

api.get("/enrolment/:lessonid",async (request,response,next) => 
{
    let results=await db.find("lessons",request.params.lessonid,{},true);
    if (results.status===200)
    {
        results={status:results.status,result:String("Enrolment: "+ JSON.parse(results.result).enrolment)};
    }
    next(results);
})

api.post("/collection/:collectionName",async(request,response,next)=>
{
    let results=await db.add(request.params.collectionName,request.body);
    next(results);
})

api.put("/collection/:collectionName/:id",async(request,response,next)=>
{
    let results=await db.update(request.params.collectionName, request.params.id,{$set:request.body});
    next(results);
})

api.delete("/collection/:collectionName/:id",async(request,response,next)=>
{
    let results=await db.delete(request.params.collectionName, request.params.id);
    next(results);
})

api.use((results,request,response,next)=>
{
    console.log("Results:",results);
    response.status(results.status).send(results.result);
})

module.exports=api;