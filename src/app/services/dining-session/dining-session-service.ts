import { inject, Injectable } from '@angular/core';
import { SUPABASE_CLIENT } from 'src/app/tokens/supabase/supabase.token';
import { NewSessionPayload, DiningSession } from './SessionTypes';
import { TableService } from '../supabase/table-management/table-service';

@Injectable({
  providedIn: 'root',
})
export class DiningSessionService {
  
  private supabase = inject(SUPABASE_CLIENT);

  async createSession(newSessionPayload: NewSessionPayload): Promise<{success: boolean, sessionId:number|null}>{   
    const sessionCreationResult = await this.supabase
    .from('dining_sessions')
    .insert([{
      table_id: newSessionPayload.table_id,
      client_id: newSessionPayload.client_id,
      guest_id: newSessionPayload.guest_id
    }])
    .select('id')
    .single();

    if(sessionCreationResult.error || !sessionCreationResult.data){
      return {success:false, sessionId:null};
    }

    return {success:true, sessionId: sessionCreationResult.data.id};
  }

  async hardDeleteSession(id: number): Promise<{success: boolean}>{
    const sessionDeletionResult = await this.supabase
      .from('dining_sessions')
      .delete()
      .match({id: id});

    if(sessionDeletionResult.error){
      return {success:false};
    }
    return {success:true};
  }

  async endSession(id: number): Promise<{success: boolean}>{
    const currentTime = new Date().toISOString();
    
    const queryResult = await this.supabase
    .from('dining_sessions')
    .update({ended_at: currentTime})
    .match({id:id});

    if(queryResult.error){
      return {success: false}
    }

    return {success: true}
  }

  async getSessionById(id: number): Promise<{success: boolean, data: DiningSession|null}>{
    const queryResult = await this.supabase
    .from('dining_session')
    .select('*')
    .eq('id',id)
    .single();

    if(queryResult.error){
      return {
        success:false,
        data:null
      }
    }
    return{
      success:true,
      data: queryResult.data
    }
  }
}
