let {MongoClient, ObjectId}=require('mongodb');

let dotenv=require('dotenv');
dotenv.config();

class DataBase
{
    constructor()
    {
        const uri=process.env.dbURI;
        this.client=new MongoClient(uri);
        this.db=this.client.db("webstore");
    }

    async connect()
    {
        try
        {
            await this.client.connect();
            console.log("Connected to MongoDB");
        }
        catch (error)
        {
            console.log("MongoDB connection failed:",error);
        }
    }

    async validation_checks(collection,toFind,id=undefined)
    {
        let error=false;
        let message="OK";
        
        const collections = await this.db.listCollections().toArray();
        const collectionName=collections.map(c => c.name);
        
        //Checks if a given collection actually exists
        if (collectionName.includes(collection))
        {
            //(If there is an id to check) checks if the id presented is valid.
            if (id!==undefined)
            {
                error=!ObjectId.isValid(toFind);
                message="Invalid Object ID";
            }
        }
        else
        {
            error=true;
            message="Invalid collection";
        }
        
        return {error:error,message:message}
    }

    async find(collectionSearch,toFind,teacherSearch,id=undefined)
    {
        let result;
        let status;

        let check=await this.validation_checks(collectionSearch,toFind,id)
        if (check.error===true)
        {
            return {status:400, result:check.message};
        }

        try
        {
            let toSearch=this.db.collection(collectionSearch);
            if (id!==undefined)
            {
                result=await toSearch.findOne({_id: new ObjectId(toFind)});
            }
            else
            {
                result=await toSearch.find(toFind).toArray();
                if (Object.keys(teacherSearch).length!==0)
                {
                    let lessonFind=[]
                    let teacherSearchResult=await this.db.collection('teachers').find(teacherSearch).toArray();

                    async function findByTeacher(toSearch,teacherid)
                    {
                        let found=await toSearch.find({teacherid:String(teacherid)}).toArray();
                        lessonFind.push(found);
                    }
                    
                    for (let teacher in teacherSearchResult)
                    {
                        await findByTeacher(toSearch,String(teacherSearchResult[teacher]._id));
                    }
                    
                    let finalLessons=result.concat(lessonFind.flat());
                    let unique=new Set(finalLessons.map(JSON.stringify));
                    result=(Array.from(unique).map(JSON.parse)).flat();
                }
            }
            result=JSON.stringify(result);
            status=200;
        }
        catch (error)
        {
            status=400;
            result=error.toString();
        }
        finally
        {
            return {status: status, result: result}
        }
    }

    async add(collectionAdd,query)
    {
        let result;
        let status;

        let check=await this.validation_checks(collectionAdd)
        if (check.error===true)
        {
            return {status:400, result:check.message};
        }
        try
        {
            let toAdd=this.db.collection(collectionAdd);
            result=await toAdd.insertOne(query);
            status=200;
        }
        catch (error)
        {
            status=400;
            result=error.toString();
        }
        finally
        {
            return {status: status, result: result}
        }
    }

    async update(collectionUpdate,id,updateTo)
    {
        let result;
        let status;

        let check=await this.validation_checks(collectionUpdate,id)
        if (check.error===true)
        {
            return {status:400, result:check.message};
        }

        try
        {
            let toUpdate=this.db.collection(collectionUpdate);
            result=await toUpdate.updateOne({_id:new ObjectId(id)},updateTo);
            status=200;
        }
        catch (error)
        {
            status=400;
            result=error.toString();
        }
        finally
        {
            return {status: status, result: result}
        }
    }

    async delete(collectionDelete,id)
    {
        let result;
        let status;

        let check=await this.validation_checks(collectionDelete,id)
        if (check.error===true)
        {
            return {status:400, result:check.message};
        }

        try
        {
            let toDelete=this.db.collection(collectionDelete);
            result=await toDelete.deleteOne({_id:new ObjectId(id)});
            status=200;
        }
        catch (error)
        {
            status=400;
            result=error.toString();
        }
        finally
        {
            return {status: status, result: result}
        }
    }

    async close()
    {
        this.client.close();
    }
}

module.exports=DataBase;