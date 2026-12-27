import LogoutButton from '@/modules/auth/componenets/LogoutButton'
import { deletePlayground, duplicatePlayground, getAllPlaygroundForCurrentUser, updatePlayground } from '@/modules/dashboard/actions'
import AddNewButton from '@/modules/dashboard/components/AddNewButton'
import AddRepo from '@/modules/dashboard/components/AddRepoButton'
import EmptyState from '@/modules/dashboard/components/empty-state'
import ProjectTable from '@/modules/dashboard/components/ProjectTable'
import React from 'react'

async function page() {
  const playgrounds = await getAllPlaygroundForCurrentUser();
  return (
    <div className='flex flex-col min-h-screen max-w-7xl px-4 py-10 mx-auto justify-start items-center'>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-4 w-full'>
        <AddNewButton/>
        <AddRepo/>
      </div>
      <div>
        {playgrounds && playgrounds.length > 0 ? 
        (<ProjectTable 
        projects={playgrounds}
        onDeleteProject={deletePlayground}
        onDuplicateProject={duplicatePlayground}
        onUpdateProject={updatePlayground}
        /> )
        : (<EmptyState />)}
      </div>
    <LogoutButton {...{children:"Logout"}}/>
    </div>
  )
}

export default page