// handler must be async function
const asyncHandler = (handler) => (req, res, next) => {
  handler(req,res,next)
    .catch((err)=>{
      next(err)
    });
};

export default asyncHandler;