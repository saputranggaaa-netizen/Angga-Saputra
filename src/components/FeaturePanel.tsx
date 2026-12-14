import React from "react";

export class FeaturePanel extends React.Component<{flag:string;children:React.ReactNode}, {status:string}> {
  state = {status:"pending"};
  private controller?: AbortController;
  static getDerivedStateFromError(){return {status:"error"}}
  componentDidMount(){void this.load()}
  componentDidUpdate(prev:Readonly<{flag:string;children:React.ReactNode}>){
    if(prev.flag!==this.props.flag) void this.load();
  }
  componentWillUnmount(){this.controller?.abort();this.controller=undefined}
  load=async()=>{
    this.controller?.abort();
    const c=this.controller=new AbortController();
    const timer=setTimeout(()=>c.abort(),8000);
    this.setState({status:"pending"});
    try{
      const r=await fetch("/api/feature-flags",{cache:"no-store",signal:c.signal});
      if(!r.ok) throw Error();
      const data=await r.json();
      if(this.controller===c)this.setState({status:data?.features?.[this.props.flag]===true?"ready":"off"});
    }catch{if(this.controller===c)this.setState({status:"error"})}
    finally{clearTimeout(timer)}
  }
  render(){
    if(this.state.status==="ready")return this.props.children;
    return <section role="status" className="p-4 rounded-xl border">
      {this.state.status==="pending"?"Memeriksa ketersediaan…":this.state.status==="off"?"Maintenance":"Fitur sementara tidak tersedia."}
      {this.state.status==="error"&& <button className="ml-2 underline" onClick={this.load}>Coba lagi</button>}
    </section>
  }
}
